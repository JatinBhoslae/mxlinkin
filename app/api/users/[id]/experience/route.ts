import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: id }
    })
    if (!profile) {
      return NextResponse.json({ experience: [] }, { status: 200 });
    }
    const experience = await prisma.experience.findMany({
      where: {
        profileId: profile.id
      },
      orderBy: {
        startDate: 'desc'
      }
    });

    return NextResponse.json({ experience }, { status: 200 });
  } catch (error) {
    console.error('Get experience error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}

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
    if (session.user.id !== id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }
    const profile = await prisma.profile.findUnique({
      where: { userId: id }
    })
    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      )
    }
    const { title, company, location, startDate, endDate, description } = await req.json()
    const exp = await prisma.experience.create({
      data: {
        profileId: profile.id,
        title,
        company,
        location,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        description
      }
    })

    return NextResponse.json(
      { experience: exp },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create experience error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
