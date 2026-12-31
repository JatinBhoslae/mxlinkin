/**
 * POST /api/posts/[id]/repost
 * Repost (share) a post to the current user's feed.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const userId = session.user.id as string

  const { id: postId } = await params

  const originalPost = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true },
  })

  if (!originalPost) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 })
  }

  // Track the share (upsert to avoid duplicates)
  const share = await prisma.share.upsert({
    where: { postId_userId: { postId, userId } },
    update: {},
    create: { postId, userId },
  })

  return NextResponse.json({ success: true, share })
}
