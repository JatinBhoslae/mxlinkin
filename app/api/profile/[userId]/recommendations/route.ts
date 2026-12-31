import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/profile/[userId]/recommendations - give a recommendation
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { title, content, relationship } = body
    const { userId: receiverId } = await params

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 })
    }

    // Verify receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId }
    })

    if (!receiver) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }

    const recommendation = await prisma.recommendation.create({
      data: {
        receiverId,
        giverId: session.user.id,
        title,
        content,
        relationship
      },

      include: {
        giver: { select: { id: true, name: true, image: true, email: true } }
      }
    });

    return NextResponse.json(recommendation, { status: 201 })
  } catch (error) {
    console.error('Create recommendation error:', error)
    return NextResponse.json(
        { error: 'Failed to create recommendation' },
        { status: 500 })
  }
}

// GET /api/profile/[userId]/recommendations - get user recommendations
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const { userId } = await params

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }
    const recommendations = await prisma.recommendation.findMany({
      where: { receiverId: userId },
      include: {
        giver: { select: { id: true, name: true, image: true, email: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(recommendations)
  } catch (error) {
    console.error('Get recommendations error:', error)
    return NextResponse.json(
        { error: 'Failed to load recommendations' },
        { status: 500 })
  }
}
