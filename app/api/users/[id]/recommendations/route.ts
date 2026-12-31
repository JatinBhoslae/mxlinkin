import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: userId } = await params

    const recommendations = await prisma.recommendation.findMany({
      where: { receiverId: userId },
      include: {
        giver: {
          include: {
            profile: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formattedRecommendations = recommendations.map((rec) => ({
      id: rec.id,
      recommenderName: rec.giver.name || 'Unknown',
      recommenderTitle: rec.giver.profile?.headline || '',
      recommenderImage: rec.giver.image,
      relationship: rec.relationship || '',
      text: rec.content,
      createdAt: rec.createdAt
    }))

    return NextResponse.json({ recommendations: formattedRecommendations })
  } catch (error) {
    console.error('Recommendations fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch recommendations' },
        { status: 500 }
      )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: userId } = await params
    const { text, relationship } = await request.json()

    if (!text || !relationship) {
      return NextResponse.json(
        { error: 'Text and relationship are required' },
        { status: 400 }
      )
    }

    // Can't recommend yourself
    if (userId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot recommend yourself' },
        { status: 400 }
      )
    }

    const recommendation = await prisma.recommendation.create({
      data: {
        content: text,
        relationship,
        title: 'Recommendation',
        giverId: session.user.id,
        receiverId: userId
      },
      include: {
        giver: {
          include: {
            profile: {
              select: {
                headline: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json({
      recommendation: {
        id: recommendation.id,
        recommenderName: recommendation.giver.name || 'Unknown',
        recommenderTitle: recommendation.giver.profile?.headline || '',
        recommenderImage: recommendation.giver.image,
        relationship: recommendation.relationship || '',
        text: recommendation.content,
        createdAt: recommendation.createdAt
      }
    })
  } catch (error) {
    console.error('Recommendation creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create recommendation' },
        { status: 500 }
      )
  }
}
