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

    const { content } = await req.json()

    if (!content) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      )
    }

    // Create comment
    const comment = await prisma.comment.create({
      data: {
        postId: id,
        authorId: session.user.id,
        content
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    });

    // Create notification for post author
    const post = await prisma.post.findUnique({
      where: { id }
    })

    if (post && post.authorId !== session.user.id) {
      await prisma.notification.create({
        data: {
          userId: post.authorId,
          type: 'NEW_COMMENT',
          data: {
            title: 'New comment on your post',
            content: `${session.user.name} commented on your post`,
            link: `/feed/${id}`,
            postId: id,
            commentId: comment.id
          }
        }
      });
    }

    return NextResponse.json(
      comment,
      { status: 201 }
    );
  } catch (error) {
    console.error('Create comment error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
