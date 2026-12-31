import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId: rawUserId } = await params
    const session = await auth()
    const currentUserId = session?.user?.id ?? null

    // Support '/profile/me' — resolve to the current user's ID
    const userId = rawUserId === 'me'
      ? (currentUserId ?? rawUserId)
      : rawUserId

    if (rawUserId === 'me' && !currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch user profile with all related data
    const profile = await prisma.profile.findFirst({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            createdAt: true,
          },
        },
        educations: {
          orderBy: { endDate: 'desc' },
        },
        experiences: {
          orderBy: { endDate: 'desc' },
        },
        skills: {
          select: {
            id: true,
            name: true,
          },
        },
        certifications: {
          orderBy: { issueDate: 'desc' },
        },
        volunteers: {
          orderBy: { endDate: 'desc' },
        },
        projects: {
          orderBy: { endDate: 'desc' },
        },
        publications: {
          orderBy: { publicationDate: 'desc' },
        },
        patents: {
          orderBy: { issueDate: 'desc' },
        },
        honors: {
          orderBy: { issueDate: 'desc' },
        },
      },
    })

    // Fetch connection status between current user and this user
    const canResolveConnection = Boolean(currentUserId) && userId !== currentUserId
    const connectionStatus = canResolveConnection
      ? await prisma.connection.findFirst({
          where: {
            OR: [
              { fromUserId: currentUserId!, toUserId: userId },
              { fromUserId: userId, toUserId: currentUserId! },
            ],
          },
          select: { status: true },
        })
      : null

    const isOwnProfile = Boolean(currentUserId) && userId === currentUserId

    const privacy = await prisma.privacySettings.findUnique({ where: { userId }, select: { showConnectionsToOthers: true } })
    const connectionCount = isOwnProfile || privacy?.showConnectionsToOthers !== false ? await prisma.connection.count({ where: { status: 'ACCEPTED', OR: [{ fromUserId: userId }, { toUserId: userId }] } }) : null

    if (!profile) {
      // Return basic user info if profile doesn't exist yet
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          image: true,
          createdAt: true,
        },
      })

      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        user: {
          ...user,
          email: isOwnProfile ? (session?.user?.email || null) : null,
        },
        profile: null,
        educations: [],
        experiences: [],
        skills: [],
        certifications: [],
        volunteers: [],
        projects: [],
        publications: [],
        patents: [],
        honors: [],
        languages: [],
        recommendations: [],
        featured: [],
        courses: [],
        organizations: [],
        causes: [],
        sectionOrder: null,
        connectionStatus: connectionStatus?.status || null,
      connectionCount,
        isOwnProfile,
      }, {
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }

    const [languages, recommendations, featured, courses] = await Promise.all([
      prisma.profileLanguage.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.recommendation.findMany({
        where: { receiverId: userId },
        include: {
          giver: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.post.findMany({
        where: { authorId: userId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          content: true,
          createdAt: true,
        },
      }),
      prisma.courseEnrollment.findMany({
        where: { userId },
        orderBy: { enrolledAt: 'desc' },
        take: 5,
        select: {
          id: true,
          enrolledAt: true,
          completedAt: true,
          course: {
            select: {
              id: true,
              title: true,
              category: true,
              level: true,
            },
          },
        },
      }),
    ])

    const organizations = Array.from(
      new Set(
        [
          ...profile.experiences.map((experience) => experience.company).filter(Boolean),
          ...profile.volunteers.map((volunteer) => volunteer.organization).filter(Boolean),
        ]
      )
    )

    const causes = Array.from(
      new Set(profile.volunteers.map((volunteer) => volunteer.cause).filter(Boolean))
    )

    const profileSettings = await prisma.profileSettings.findUnique({
      where: { userId },
      select: { sectionOrder: true },
    })

    return NextResponse.json({
      user: {
        ...profile.user,
        email: isOwnProfile ? (session?.user?.email || null) : (profile.contactEmail || null),
      },
      profile: {
        id: profile.id,
        headline: profile.headline,
        pronouns: profile.pronouns,
        bio: profile.bio,
        about: profile.about,
        location: profile.location,
        industry: profile.industry,
        currentPosition: profile.currentPosition,
        company: profile.company,
        website: profile.website,
        contactEmail: profile.contactEmail,
        contactPhone: profile.contactPhone,
        instantMessaging: profile.instantMessaging,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        country: profile.country,
        zipCode: profile.zipCode,
        birthday: profile.birthday,
        services: profile.services,
        photoUrl: profile.user.image || profile.photoUrl,
        bannerKey: profile.bannerKey,
        customUrl: profile.customUrl,
        openToWork: profile.openToWork,
        openToWorkJobTypes: profile.openToWorkJobTypes,
        openToWorkRemote: profile.openToWorkRemote,
        openToWorkRoles: profile.openToWorkRoles,
        openToWorkLocations: profile.openToWorkLocations,
      },
      educations: profile.educations,
      experiences: profile.experiences,
      skills: profile.skills,
      certifications: profile.certifications,
      volunteers: profile.volunteers,
      projects: profile.projects,
      publications: profile.publications,
      patents: profile.patents,
      honors: profile.honors,
      languages,
      recommendations,
      featured,
      courses,
      organizations,
      causes,
      sectionOrder: profileSettings?.sectionOrder || null,
      connectionStatus: connectionStatus?.status || null,
      connectionCount,
      isOwnProfile,
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Error fetching profile:', error)
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}
