import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/feed/[postId]/comments - Get all comments
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    const session = await auth()
    const currentUserId = session?.user?.id ?? null
    const { postId } = await params

    const commentSelection = {
      id: true,
      content: true,
      createdAt: true,
      parentId: true,
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
        },
      },
      reactions: {
        select: {
          type: true,
          userId: true,
        },
      },
      shares: {
        select: {
          userId: true,
        },
      },
    }

    type RawCommentNode = {
      id: string
      content: string
      createdAt: Date
      parentId: string | null
      author: {
        id: string
        name: string | null
        image: string | null
        email: string
      }
      reactions: Array<{
        type: 'LIKE' | 'DISLIKE'
        userId: string
      }>
      shares: Array<{
        userId: string
      }>
    }

    type EnrichedCommentNode = {
      id: string
      content: string
      createdAt: Date
      parentId: string | null
      author: {
        id: string
        name: string | null
        image: string | null
        email: string
      }
      likeCount: number
      dislikeCount: number
      repostCount: number
      likedByMe: boolean
      dislikedByMe: boolean
      repostedByMe: boolean
      replies: EnrichedCommentNode[]
    }

    const mapComment = (comment: RawCommentNode): EnrichedCommentNode => {
      const likeCount = comment.reactions.filter((reaction) => reaction.type === 'LIKE').length
      const dislikeCount = comment.reactions.filter((reaction) => reaction.type === 'DISLIKE').length
      const repostCount = comment.shares.length

      return {
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt,
        parentId: comment.parentId,
        author: comment.author,
        likeCount,
        dislikeCount,
        repostCount,
        likedByMe: Boolean(currentUserId && comment.reactions.some((reaction) => reaction.type === 'LIKE' && reaction.userId === currentUserId)),
        dislikedByMe: Boolean(currentUserId && comment.reactions.some((reaction) => reaction.type === 'DISLIKE' && reaction.userId === currentUserId)),
        repostedByMe: Boolean(currentUserId && comment.shares.some((share) => share.userId === currentUserId)),
        replies: [],
      }
    }

    const allComments = await prisma.comment.findMany({
      where: {
        postId,
      },
      select: commentSelection,
      orderBy: {
        createdAt: 'asc',
      },
    })

    const commentsById = new Map<string, EnrichedCommentNode>()
    for (const comment of allComments) {
      commentsById.set(comment.id, mapComment(comment))
    }

    const rootComments: EnrichedCommentNode[] = []
    for (const rawComment of allComments) {
      const current = commentsById.get(rawComment.id)
      if (!current) continue

      if (rawComment.parentId) {
        const parent = commentsById.get(rawComment.parentId)
        if (parent) {
          parent.replies.push(current)
          continue
        }
      }

      rootComments.push(current)
    }

    rootComments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

    return NextResponse.json(rootComments)
  } catch (error) {
    console.error('Comments GET error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch comments' },
        { status: 500 })
  }
}

// POST /api/feed/[postId]/comments - Add comment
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
    const { content, parentId } = body

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Comment content is required' },
        { status: 400 })
    }

    if (content.length > 2000) {
      return NextResponse.json(
        { error: 'Comment exceeds 2000 characters' },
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

    // If it's a reply, verify parent comment exists
    if (parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId }
      })

      if (!parentComment) {
        return NextResponse.json(
        { error: 'Parent comment not found' },
        { status: 404 })
      }

      if (parentComment.postId !== postId) {
        return NextResponse.json(
        { error: 'Invalid parent comment' },
        { status: 400 })
      }
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: session.user.id,
        content,
        parentId: parentId || null
      },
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
    });

    return NextResponse.json(comment, { status: 201 })
  } catch (error) {
    console.error('Comment POST error:', error)
    return NextResponse.json(
        { error: 'Failed to create comment' },
        { status: 500 })
  }
}
