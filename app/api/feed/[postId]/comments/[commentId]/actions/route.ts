import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

type CommentAction = 'like' | 'dislike' | 'repost'

const mapReactionType = (action: 'like' | 'dislike') => {
  return action === 'like' ? 'LIKE' : 'DISLIKE'
}

const isValidAction = (value: unknown): value is CommentAction => {
  return value === 'like' || value === 'dislike' || value === 'repost'
}

const getCommentActionState = async (commentId: string, userId: string) => {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: {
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
    },
  })

  if (!comment) {
    return null
  }

  const likeCount = comment.reactions.filter((reaction) => reaction.type === 'LIKE').length
  const dislikeCount = comment.reactions.filter((reaction) => reaction.type === 'DISLIKE').length
  const repostCount = comment.shares.length

  return {
    likeCount,
    dislikeCount,
    repostCount,
    likedByMe: comment.reactions.some((reaction) => reaction.type === 'LIKE' && reaction.userId === userId),
    dislikedByMe: comment.reactions.some((reaction) => reaction.type === 'DISLIKE' && reaction.userId === userId),
    repostedByMe: comment.shares.some((share) => share.userId === userId),
  }
}

const verifyCommentInPost = async (postId: string, commentId: string) => {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { id: true, postId: true },
  })

  if (!comment) {
    return { ok: false as const, status: 404, error: 'Comment not found' }
  }

  if (comment.postId !== postId) {
    return { ok: false as const, status: 400, error: 'Invalid comment for post' }
  }

  return { ok: true as const }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string; commentId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { postId, commentId } = await params
    const body = await req.json()
    const action = body?.action

    if (!isValidAction(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const validation = await verifyCommentInPost(postId, commentId)
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: validation.status })
    }

    if (action === 'repost') {
      await prisma.commentShare.upsert({
        where: {
          commentId_userId: {
            commentId,
            userId: session.user.id,
          },
        },
        create: {
          commentId,
          userId: session.user.id,
        },
        update: {},
      })
    } else {
      await prisma.commentReaction.upsert({
        where: {
          commentId_userId: {
            commentId,
            userId: session.user.id,
          },
        },
        create: {
          commentId,
          userId: session.user.id,
          type: mapReactionType(action),
        },
        update: {
          type: mapReactionType(action),
        },
      })
    }

    const state = await getCommentActionState(commentId, session.user.id)
    if (!state) {
      return NextResponse.json({ error: 'Comment not found after update' }, { status: 404 })
    }

    return NextResponse.json(state)
  } catch (error) {
    console.error('Comment action POST error:', error)
    return NextResponse.json({ error: 'Failed to update comment action' }, { status: 500 })
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string; commentId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { postId, commentId } = await params
    const body = await req.json().catch(() => ({}))
    const action = body?.action

    if (!isValidAction(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const validation = await verifyCommentInPost(postId, commentId)
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: validation.status })
    }

    if (action === 'repost') {
      await prisma.commentShare.deleteMany({
        where: {
          commentId,
          userId: session.user.id,
        },
      })
    } else {
      await prisma.commentReaction.deleteMany({
        where: {
          commentId,
          userId: session.user.id,
          type: mapReactionType(action),
        },
      })
    }

    const state = await getCommentActionState(commentId, session.user.id)
    if (!state) {
      return NextResponse.json({ error: 'Comment not found after update' }, { status: 404 })
    }

    return NextResponse.json(state)
  } catch (error) {
    console.error('Comment action DELETE error:', error)
    return NextResponse.json({ error: 'Failed to remove comment action' }, { status: 500 })
  }
}
