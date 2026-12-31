import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

// GET /api/user/recommendations - Get current user's received and given recommendations
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'received' // 'received' or 'given'

    let recommendations

    if (type === 'given') {
      recommendations = await prisma.recommendation.findMany({
        where: { giverId: session.user.id },
        include: {
          receiver: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: {
                  headline: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      const formattedRecs = recommendations.map((rec) => ({
        id: rec.id,
        giverName: rec.receiver.name || 'Unknown',
        giverTitle: rec.receiver.profile?.headline || '',
        giverImage: rec.receiver.image || '',
        relationship: rec.relationship || '',
        content: rec.content,
        isPublic: true,
        createdAt: rec.createdAt.toISOString(),
        upvotes: 0,
        replies: 0
      }))

      return NextResponse.json({ recommendations: formattedRecs })
    } else {
      // Received recommendations
      recommendations = await prisma.recommendation.findMany({
        where: { receiverId: session.user.id },
        include: {
          giver: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: {
                  headline: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      const formattedRecs = recommendations.map((rec) => ({
        id: rec.id,
        giverName: rec.giver.name || 'Unknown',
        giverTitle: rec.giver.profile?.headline || '',
        giverImage: rec.giver.image || '',
        relationship: rec.relationship || '',
        content: rec.content,
        isPublic: true,
        createdAt: rec.createdAt.toISOString(),
        upvotes: 0,
        replies: 0
      }))

      return NextResponse.json({ recommendations: formattedRecs })
    }
  } catch (error) {
    console.error('Fetch user recommendations error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch recommendations' },
        { status: 500 })
  }
}
