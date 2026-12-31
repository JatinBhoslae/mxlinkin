import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()

  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        image: true,
        emailVerified: true,
        profile: {
          select: {
            headline: true,
            bio: true,
            location: true,
            skills: true,
            avatarKey: true,
            photoUrl: true,
            bannerKey: true,
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }

    return NextResponse.json({
      ...user,
      profile: user.profile
        ? { ...user.profile, photoUrl: user.image || user.profile.photoUrl }
        : user.profile,
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch profile' },
        { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const session = await auth()

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { name, headline, bio, location, skills } = body;

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name: name !== undefined ? name : undefined,
        profile: {
          upsert: {
            create: {
              headline: headline || null,
              bio: bio || null,
              location: location || null,
              skills: skills || []
            },
            update: {
              ...(headline !== undefined && { headline }),
              ...(bio !== undefined && { bio }),
              ...(location !== undefined && { location }),
              ...(skills !== undefined && { skills })
            }
          }
        }
      },
      select: {
        id: true,
        name: true,
        image: true,
        profile: {
          select: {
            headline: true,
            bio: true,
            location: true,
            skills: true
          }
        }
      }
    })

    return NextResponse.json(updatedUser)
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 })
  }
}
