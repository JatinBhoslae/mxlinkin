import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/feed/[postId] - Get single post with comments
// QA remediation (GET): post navigation, visibility or shared composer.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    const { postId } = await params
    const session = await auth()

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true
          }
        },
        reactions: {
          select: {
            id: true,
            type: true,
            userId: true
          }
        },
        comments: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                image: true,
                email: true
              }
            },
            replies: {
              include: {
                author: {
                  select: {
                    id: true,
                    name: true,
                    image: true,
                    email: true
                  }
                }
              }
            }
          },
          where: {
            parentId: null
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        hashtags: {
          select: {
            name: true
          }
        },
        media: {
          select: {
            url: true,
            contentType: true
          }
        },
        _count: {
          select: {
            comments: true,
            reactions: true,
            shares: true
          }
        }
      }
    })

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 })
    }

    if (post.visibility === 'PRIVATE' && post.authorId !== session?.user?.id) return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    if (post.visibility === 'CONNECTIONS' && post.authorId !== session?.user?.id) {
      const viewer = session?.user?.id
      const connection = viewer && await prisma.connection.findFirst({ where: { status: 'ACCEPTED', OR: [{ fromUserId: viewer, toUserId: post.authorId }, { fromUserId: post.authorId, toUserId: viewer }] }, select: { id: true } })
      if (!connection) return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }
    // Increment view count
    await prisma.post.update({
      where: { id: postId },
      data: {
        viewCount: {
          increment: 1,
        },
      }
    })

    return NextResponse.json({
      ...post,
      userReaction: post.reactions.find((r) => r.userId === session?.user?.id)?.type || null,
      reactionCounts: post.reactions.reduce(
        (acc, r) => {
          acc[r.type] = (acc[r.type] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      ),
    })
  } catch (error) {
    console.error('Post GET error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch post' },
        { status: 500 })
  }
}

// PUT /api/feed/[postId] - Update post (author only)
export async function PUT(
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
    const { content, visibility } = body

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true }
    })

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 })
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    const updated = await prisma.post.update({
      where: { id: postId },

      data: {
        content: content || undefined
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true
          }
        },
        reactions: {
          select: {
            id: true,
            type: true,
            userId: true
          }
        },
        _count: {
          select: {
            comments: true,
            reactions: true,
            shares: true
          }
        }
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Post PUT error:', error)
    return NextResponse.json(
        { error: 'Failed to update post' },
        { status: 500 })
  }
}

// DELETE /api/feed/[postId] - Delete post (author only)
export async function DELETE(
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
      where: { id: postId },
      select: { authorId: true }
    })

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 })
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    await prisma.post.delete({
      where: { id: postId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Post DELETE error:', error)
    return NextResponse.json(
        { error: 'Failed to delete post' },
        { status: 500 })
  }
}
