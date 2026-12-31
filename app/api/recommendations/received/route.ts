/**
 * GET /api/recommendations/received
 * Returns recommendations written by others for the current user.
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
    const received = await prisma.recommendation.findMany({
      where: { receiverId: session.user.id },
      include: {
        giver: {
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

    return NextResponse.json(received)
  } catch (error) {
    console.error('Get received recommendations error:', error)
    return NextResponse.json({ error: 'Failed to get recommendations' }, { status: 500 })
  }
}
