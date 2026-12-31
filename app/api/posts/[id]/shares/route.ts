import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const { id: postId } = await params

    // Check if post exists
    const post = await prisma.post.findUnique({
      where: { id: postId },
    })

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    // Create share (or return existing)
    const share = await prisma.share.upsert({
      where: {
        postId_userId: {
          postId,
          userId: user.id,
        },
      },
      create: {
        postId,
        userId: user.id,
      },
      update: {},
    })

    return NextResponse.json(share)
  } catch (error) {
    console.error('Error sharing post:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
