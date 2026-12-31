// Who Viewed My Profile - Track anonymous and known profile viewers
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { profileId, source, isAnonymous } = await req.json()

    if (!profileId) {
      return NextResponse.json(
        { error: 'Profile ID required' },
        { status: 400 })
    }

    // QA: use the authenticated viewer identity and honor the private-view preference.
    const preference = await prisma.privacySettings.findUnique({where:{userId:session.user.id},select:{showProfileViewers:true}})
    // Create profile view
    const view = await prisma.profileView.create({
      data: {
        profileId,
        viewerId: isAnonymous || preference?.showProfileViewers === false ? null : session.user.id,
        source: source || 'direct'
      }
    })

    return NextResponse.json({ view })
  } catch (err) {
    console.error('Failed to record profile view:', err)
    return NextResponse.json(
        { error: 'Failed to record view' },
        { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'MY_VIEWERS'
    const limit = parseInt(searchParams.get('limit') || '20')
    const days = parseInt(searchParams.get('days') || '30')

    if (type === 'MY_VIEWERS') {
      // Get user's profile ID
      const userProfile = await prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { id: true }
      })

      if (!userProfile) {
        return NextResponse.json({ views: [], summary: {} })
      }

      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - days)

      const views = await prisma.profileView.findMany({
        where: {
          profileId: userProfile.id,
          viewedAt: { gte: thirtyDaysAgo }
        },
        include: {
          viewer: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              profile: {
                select: {
                  headline: true,
                  location: true
                }
              }
            }
          }
        },
        orderBy: { viewedAt: 'desc' },
        take: limit
      });

      // Count anonymous vs known
      const anonymousCount = views.filter((v) => !v.viewerId).length
      const knownCount = views.length - anonymousCount

      return NextResponse.json({
        views,
        summary: {
          totalViewers: views.length,
          anonymousViewers: anonymousCount,
          knownViewers: knownCount,
          timeframe: `Last ${days} days`
        }
      })
    }

    if (type === 'PROFILE_STATS') {
      // Get viewing statistics for the user's profile
      const userProfile = await prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { id: true }
      })

      if (!userProfile) {
        return NextResponse.json({
          uniqueViewers: 0,
          totalViews: 0,
          anonymousViewers: 0
        })
      }

      const allViews = await prisma.profileView.findMany({
        where: { profileId: userProfile.id }
      })

      const anonymousCount = allViews.filter((v) => !v.viewerId).length
      const uniqueViewers = new Set(allViews.map((v) => v.viewerId)).size + anonymousCount

      return NextResponse.json({
        uniqueViewers,
        totalViews: allViews.length,
        anonymousViewers: anonymousCount
      })
    }

    return NextResponse.json(
        { error: 'Invalid type' },
        { status: 400 })
  } catch (err) {
    console.error('Failed to fetch profile views:', err)
    return NextResponse.json(
        { error: 'Failed to fetch views' },
        { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const viewId = searchParams.get('viewId')

    if (!viewId) {
      return NextResponse.json(
        { error: 'View ID required' },
        { status: 400 })
    }

    await prisma.profileView.delete({
      where: { id: viewId }
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Failed to delete profile view:', err)
    return NextResponse.json(
        { error: 'Failed to delete view' },
        { status: 500 })
  }
}
