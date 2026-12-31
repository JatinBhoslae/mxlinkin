/**
 * GET /api/recommendations/given
 * Returns recommendations written by the current user for others.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(_req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const given = await prisma.recommendation.findMany({
      where: { giverId: session.user.id },
      include: {
        receiver: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: { select: { headline: true, company: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(given)
  } catch (error) {
    console.error('Get given recommendations error:', error)
    return NextResponse.json({ error: 'Failed to get recommendations' }, { status: 500 })
  }
}
