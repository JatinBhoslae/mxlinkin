// QA remediation: profile input validation and visibility.
import { profileFieldErrors } from '@/lib/qa-validation'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// QA remediation (PUT): profile input validation and visibility.
export async function PUT(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    const userId = session.user.id

    const body = await req.json()
    const {
      headline,
      pronouns,
      bio,
      about,
      location,
      industry,
      currentPosition,
      company,
      website,
      contactEmail,
      contactPhone,
      instantMessaging,
      address,
      city,
      state,
      country,
      zipCode,
      birthday,
      services,
      photoUrl,
      bannerKey,
      customUrl,
    } = body

    const fieldErrors = profileFieldErrors({ contactPhone, birthday, website })
    if (Object.keys(fieldErrors).length) return NextResponse.json({ error: Object.values(fieldErrors)[0], fieldErrors }, { status: 400 })
    // If custom URL was changed, verify uniqueness
    if (customUrl) {
      const existingCustomUrl = await prisma.profile.findFirst({
        where: {
          customUrl,
          userId: { not: userId },
        },
      })

      if (existingCustomUrl) {
        return NextResponse.json(
          { error: 'Custom URL already taken' },
          { status: 400 }
        )
      }
    }

    const profile = await prisma.$transaction(async (transaction) => {
      const existingProfile = await transaction.profile.findUnique({
        where: { userId },
      })

      const updatedProfile = existingProfile
        ? await transaction.profile.update({
            where: { userId },
            data: {
              headline: headline ?? existingProfile.headline,
              pronouns: pronouns ?? existingProfile.pronouns,
              bio: bio ?? existingProfile.bio,
              about: about ?? existingProfile.about,
              location: location ?? existingProfile.location,
              industry: industry ?? existingProfile.industry,
              currentPosition: currentPosition ?? existingProfile.currentPosition,
              company: company ?? existingProfile.company,
              website: website ?? existingProfile.website,
              contactEmail: contactEmail ?? existingProfile.contactEmail,
              contactPhone: contactPhone ?? existingProfile.contactPhone,
              instantMessaging: instantMessaging ?? existingProfile.instantMessaging,
              address: address ?? existingProfile.address,
              city: city ?? existingProfile.city,
              state: state ?? existingProfile.state,
              country: country ?? existingProfile.country,
              zipCode: zipCode ?? existingProfile.zipCode,
              birthday: birthday === undefined ? existingProfile.birthday : birthday ? new Date(birthday) : null,
              services: Array.isArray(services) ? services : existingProfile.services,
              photoUrl: photoUrl ?? existingProfile.photoUrl,
              bannerKey: bannerKey ?? existingProfile.bannerKey,
              customUrl: customUrl ?? existingProfile.customUrl,
            },
          })
        : await transaction.profile.create({
            data: {
              userId,
              headline: headline || null,
              pronouns: pronouns || null,
              bio: bio || null,
              about: about || null,
              location: location || null,
              industry: industry || null,
              currentPosition: currentPosition || null,
              company: company || null,
              website: website || null,
              contactEmail: contactEmail || null,
              contactPhone: contactPhone || null,
              instantMessaging: instantMessaging || null,
              address: address || null,
              city: city || null,
              state: state || null,
              country: country || null,
              zipCode: zipCode || null,
              birthday: birthday ? new Date(birthday) : null,
              services: Array.isArray(services) ? services : [],
              photoUrl: photoUrl || null,
              bannerKey: bannerKey || null,
              customUrl: customUrl || null,
            },
          })

      if (body.name || photoUrl !== undefined) {
        await transaction.user.update({
          where: { id: userId },
          data: {
            ...(body.name && { name: body.name }),
            ...(photoUrl !== undefined && { image: photoUrl }),
          },
        })
      }

      return updatedProfile
    })

    return NextResponse.json({
      success: true,
      profile,
      // Clients (any tab) use this to sync the new images globally
      imageSync:
        photoUrl !== undefined || bannerKey !== undefined
          ? { userId, photoUrl: photoUrl ?? profile.photoUrl, bannerUrl: bannerKey ?? profile.bannerKey }
          : undefined,
    })
  } catch (error) {
    console.error('Error updating profile:', error)
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const [profile, followersCount] = await Promise.all([
      prisma.profile.findUnique({
        where: { userId: session.user.id },
        include: {
          experiences: {
            where: { isCurrent: true },
            select: {
              title: true,
              company: true,
              isCurrent: true,
            },
            orderBy: { startDate: 'desc' },
            take: 1,
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      }),
      prisma.follow.count({
        where: { followeeId: session.user.id },
      }),
    ])

    return NextResponse.json({
      profile: profile ? { ...profile, followersCount } : null,
      user: profile?.user || null,
      followersCount,
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Error fetching current user profile:', error)
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}
