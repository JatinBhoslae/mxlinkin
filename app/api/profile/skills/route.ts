// QA remediation: recognized skills, duplicate handling and persistence.
import { knownSkill } from '@/lib/profile-catalog'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/profile/skills - add skill
// QA remediation (POST): recognized skills, duplicate handling and persistence.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const name = knownSkill(body.name)

    if (!name) {
      return NextResponse.json(
        { error: 'Choose a recognized skill' },
        { status: 400 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id }
    })

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 })
    }

    const existing = await prisma.skill.findFirst({ where: { profileId: profile.id, name: { equals: name.trim(), mode: 'insensitive' } } })
    if (existing) return NextResponse.json(existing)
    const skill = await prisma.skill.upsert({
      where: { profileId_name: { profileId: profile.id, name: name.trim() } },
      update: {},
      create: {
        profileId: profile.id,
        name: name.trim()
      }
    })

    return NextResponse.json(skill, { status: 201 })
  } catch (error) {
    console.error('Create skill error:', error)
    return NextResponse.json(
        { error: 'Failed to add skill' },
        { status: 500 })
  }
}

// GET /api/profile/skills?userId=... - get user skills with endorsement counts
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId },
      select: { id: true }
    })

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 })
    }

    const skills = await prisma.skill.findMany({
      where: { profileId: profile.id },

      include: {
        _count: { select: { endorsements: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(skills)
  } catch (error) {
    console.error('Get skills error:', error)
    return NextResponse.json(
        { error: 'Failed to load skills' },
        { status: 500 })
  }
}
