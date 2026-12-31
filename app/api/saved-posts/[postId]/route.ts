/**
 * DELETE /api/saved-posts/[postId]  — unsave a specific post
 * GET    /api/saved-posts/[postId]  — check if a post is saved
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { postId } = await params

  try {
    const saved = await prisma.savedPost.findUnique({
      where: { postId_userId: { postId, userId: session.user.id } },
    })
    return NextResponse.json({ saved: Boolean(saved), savedAt: saved?.savedAt ?? null })
  } catch (error) {
    console.error('Check saved post error:', error)
    return NextResponse.json({ error: 'Failed to check saved post' }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { postId } = await params

  try {
    await prisma.savedPost.deleteMany({
      where: { userId: session.user.id, postId },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Unsave post error:', error)
    return NextResponse.json({ error: 'Failed to unsave post' }, { status: 500 })
  }
}
