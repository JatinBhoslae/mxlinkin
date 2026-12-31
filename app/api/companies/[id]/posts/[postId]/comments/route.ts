import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> },
) {
  const { id: companyId, postId } = await params
  const post = await prisma.companyPost.findFirst({
    where: { id: postId, companyId },
    select: { id: true },
  })

  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 })
  }

  const comments = await prisma.companyPostComment.findMany({
    where: { postId },
    orderBy: { createdAt: 'desc' },
    include: {
      author: {
        select: { id: true, name: true, image: true },
      },
    },
  })

  return NextResponse.json(comments)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id: companyId, postId } = await params
  const post = await prisma.companyPost.findFirst({
    where: { id: postId, companyId },
    select: { id: true },
  })
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  if (typeof body?.content !== 'string' || !body.content.trim()) {
    return NextResponse.json({ error: 'Comment content is required' }, { status: 400 })
  }

  const comment = await prisma.companyPostComment.create({
    data: {
      postId,
      authorId: session.user.id,
      content: body.content.trim(),
    },
    include: {
      author: {
        select: { id: true, name: true, image: true },
      },
    },
  })

  return NextResponse.json(comment, { status: 201 })
}
