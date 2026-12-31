import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get saved posts
    const savedPosts = await prisma.savedPost.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        post: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                image: true
              }
            },
            _count: {
              select: {
                reactions: true,
                comments: true
              }
            }
          }
        }
      },
      orderBy: {
        savedAt: 'desc'
      }
    });

    return NextResponse.json(
      { savedPosts },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get saved posts error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { postId } = await req.json()

    if (!postId) {
      return NextResponse.json(
        { error: 'postId is required' },
        { status: 400 }
      )
    }

    // Check if already saved
    const existing = await prisma.savedPost.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: session.user.id
        }
      }
    })

    if (existing) {
      // Unsave
      await prisma.savedPost.delete({
        where: {
          postId_userId: {
            postId,
            userId: session.user.id
          }
        }
      })

      return NextResponse.json(
        { message: 'Post unsaved' },
        { status: 200 }
      )
    } else {
      // Save
      const saved = await prisma.savedPost.create({
        data: {
          postId,
          userId: session.user.id
        }
      })

      return NextResponse.json(
        { saved },
        { status: 201 }
      )
    }
  } catch (error) {
    console.error('Save post error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
