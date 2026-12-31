import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const session = await auth()

    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    // Check if post exists
    const post = await prisma.post.findUnique({
      where: { id }
    })
    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      )
    }

    // Check if already liked
    const existingLike = await prisma.reaction.findUnique({
      where: {
        postId_userId: {
          postId: id,
          userId: session.user.id
        }
      }
    })

    if (existingLike) {
      // Unlike
      await prisma.reaction.delete({
        where: {
          postId_userId: {
            postId: id,
            userId: session.user.id
          }
        }
      })

      return NextResponse.json(
        { message: 'Post unliked' },
  { status: 200 },
      )
    } else {
      // Like
      await prisma.reaction.create({
        data: {
          postId: id,
          userId: session.user.id,
          type: 'LIKE'
        }
      })

      return NextResponse.json(
        { message: 'Post liked' },
  { status: 201 },
      )
    }
  } catch (error) {
    console.error('Like post error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
