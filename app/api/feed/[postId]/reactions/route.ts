import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/feed/[postId]/reactions - Add or update reaction
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { postId } = await params
    const body = await req.json()
    const { type } = body

    if (!['LIKE', 'CELEBRATE', 'SUPPORT', 'INSIGHTFUL', 'CURIOUS'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid reaction type' },
        { status: 400 })
    }

    const post = await prisma.post.findUnique({
      where: { id: postId }
    })

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 })
    }

    // Check if reaction already exists
    const existing = await prisma.reaction.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: session.user.id
        }
      }
    })

    let reaction
    if (existing) {
      if (existing.type === type) {
        // Remove reaction if same type clicked again
        await prisma.reaction.delete({
          where: {
            postId_userId: {
              postId,
              userId: session.user.id
            }
          }
        })
        reaction = null
      } else {
        // Update reaction type
        reaction = await prisma.reaction.update({
          where: {
            postId_userId: {
              postId,
              userId: session.user.id
            }
          },
          data: { type }
        });
      }
    } else {
      // Create new reaction
      reaction = await prisma.reaction.create({
        data: {
          postId,
          userId: session.user.id,
          type
        }
      });
    }

    // Get updated reaction counts
    const reactions = await prisma.reaction.groupBy({
      by: ['type'],
      where: { postId },
      _count: {
        type: true
      }
    })

    const reactionCounts = reactions.reduce(
      (acc, r) => {
        acc[r.type] = r._count.type
        return acc
      }, {} as Record<string, number>
    )

    return NextResponse.json({
      reaction,
      reactionCounts
    })
  } catch (error) {
    console.error('Reaction POST error:', error)
    return NextResponse.json(
        { error: 'Failed to add reaction' },
        { status: 500 })
  }
}

// GET /api/feed/[postId]/reactions - Get reaction stats
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    const { postId } = await params

    const reactions = await prisma.reaction.groupBy({
      by: ['type'],
      where: { postId },
      _count: {
        type: true
      }
    })

    const reactionCounts = reactions.reduce(
      (acc, r) => {
        acc[r.type] = r._count.type
        return acc
      },
      {} as Record<string, number>
    )

    return NextResponse.json({ reactionCounts })
  } catch (error) {
    console.error('Reactions GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reactions' },
      { status: 500 })
  }
}
