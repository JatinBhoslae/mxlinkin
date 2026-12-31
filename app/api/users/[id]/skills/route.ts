// QA remediation: recognized skills, duplicate handling and persistence.
import { knownSkill } from '@/lib/profile-catalog'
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
      return NextResponse.json({ skills: [] }, { status: 200 });
    }
    const skills = await prisma.skill.findMany({
      where: {
        profileId: profile.id
      },
      include: {
        _count: {
          select: { endorsements: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({ skills }, { status: 200 })
  } catch (error) {
    console.error('Get skills error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}

// QA remediation (POST): recognized skills, duplicate handling and persistence.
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

    const name = knownSkill((await req.json()).name)
    if (!name) return NextResponse.json({ error: 'Choose a recognized skill' }, { status: 400 })
    const existing = await prisma.skill.findFirst({ where: { profileId: profile.id, name: { equals: name, mode: 'insensitive' } } })
    if (existing) return NextResponse.json({ skill: existing })
    const skill = await prisma.skill.create({
      data: {
        profileId: profile.id,
        name
      }
    })

    return NextResponse.json(
      { skill },
      { status: 201 }
    )
  } catch (error) {
    console.error('Create skill error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
