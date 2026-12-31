import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const isRecommended = searchParams.get('recommended') === 'true'

    if (isRecommended) {
      const companies = await prisma.company.findMany({
        take: 12,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              followers: true,
              jobs: true,
            },
          },
        },
      })

      const userFollows = await prisma.companyFollower.findMany({
        where: { userId: session.user.id },
        select: { companyId: true },
      })
      const followedSet = new Set(userFollows.map((f) => f.companyId))

      const pages = companies.map((c) => ({
        id: c.id,
        name: c.name,
        tagline: c.tagline,
        description: c.description,
        industry: c.industry || 'Technology & Business',
        location: c.location,
        logo: c.logoUrl,
        followerCount: c._count.followers,
        jobCount: c._count.jobs,
        isFollowing: followedSet.has(c.id),
      }))

      return NextResponse.json({ pages })
    }

    const follows = await prisma.companyFollower.findMany({
      where: { userId: session.user.id },
      include: {
        company: {
          include: {
            _count: {
              select: {
                followers: true,
                jobs: true,
              },
            },
          },
        },
      },
      orderBy: { followedAt: 'desc' },
    })

    const pages = follows.map((follow) => ({
      id: follow.company.id,
      name: follow.company.name,
      tagline: follow.company.tagline,
      description: follow.company.description,
      industry: follow.company.industry || 'Technology & Business',
      location: follow.company.location,
      logo: follow.company.logoUrl,
      website: follow.company.website,
      followerCount: follow.company._count.followers,
      jobCount: follow.company._count.jobs,
      isFollowing: true,
      followedAt: follow.followedAt,
    }))

    return NextResponse.json({ pages })
  } catch (error) {
    console.error('Network pages error:', error)
    return NextResponse.json({ error: 'Failed to load followed pages' }, { status: 500 })
  }
}
