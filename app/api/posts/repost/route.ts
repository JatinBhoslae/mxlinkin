/**
 * POST /api/posts/repost
 * Alternate repost endpoint (body: { postId, comment? })
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { postId, comment } = await req.json()
    if (!postId) {
      return NextResponse.json({ error: 'postId is required' }, { status: 400 })
    }

    const originalPost = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    })

    if (!originalPost) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    await prisma.share.upsert({
      where: { postId_userId: { postId, userId: session.user.id } },
      update: {},
      create: { postId, userId: session.user.id },
    })

    return NextResponse.json({ success: true, postId })
  } catch (error) {
    console.error('Repost error:', error)
    return NextResponse.json({ error: 'Failed to repost' }, { status: 500 })
  }
}
