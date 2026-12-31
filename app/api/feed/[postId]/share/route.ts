import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/feed/[postId]/share - Share a post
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

    const post = await prisma.post.findUnique({
      where: { id: postId }
    })

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 })
    }

    // Check if already shared
    const existing = await prisma.share.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: session.user.id
        }
      }
    })

    let share
    if (existing) {
      // Remove share if already shared
      await prisma.share.delete({
        where: {
          postId_userId: {
            postId,
            userId: session.user.id
          }
        }
      })
      share = null
    } else {
      // Create share
      share = await prisma.share.create({
        data: {
          postId,
          userId: session.user.id
        }
      })
    }

    return NextResponse.json({
      share,
      shareCount: await prisma.share.count({ where: { postId } })
    })
  } catch (error) {
    console.error('Share POST error:', error)
    return NextResponse.json(
        { error: 'Failed to share post' },
        { status: 500 })
  }
}

// GET /api/feed/[postId]/share - Get share count
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    const session = await auth()
    const { postId } = await params

    const shareCount = await prisma.share.count({
      where: { postId }
    })

    const isShared = session?.user?.id
      ? Boolean(
          await prisma.share.findUnique({
            where: {
              postId_userId: {
                postId,
                userId: session.user.id,
              },
            },
            select: { id: true },
          }),
        )
      : false

    return NextResponse.json({ shareCount, isShared })
  } catch (error) {
    console.error('Share GET error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch share count' },
        { status: 500 })
  }
}
