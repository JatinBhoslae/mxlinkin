// QA remediation: recognized skills, duplicate handling and persistence.
import { knownSkill } from '@/lib/profile-catalog'
/**
 * GET  /api/skills/me  — list all skills for the current user
 * POST /api/skills/me  — add a skill for the current user
 *
 * Thin wrapper that injects the current user's ID into the profile/skills handler.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    })

    if (!profile) {
      return NextResponse.json({ skills: [] })
    }

    const skills = await prisma.skill.findMany({
      where: { profileId: profile.id },
      include: {
        endorsements: {
          select: { id: true, endorserId: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({ skills })
  } catch (error) {
    console.error('Get my skills error:', error)
    return NextResponse.json({ error: 'Failed to get skills' }, { status: 500 })
  }
}

// QA remediation (POST): recognized skills, duplicate handling and persistence.
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const name = knownSkill((await req.json()).name)

    if (!name) {
      return NextResponse.json({ error: 'Choose a recognized skill' }, { status: 400 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    })

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    const skill = await prisma.skill.upsert({
      where: { profileId_name: { profileId: profile.id, name: name.trim() } },
      update: {},
      create: { profileId: profile.id, name: name.trim() },
    })

    return NextResponse.json(skill, { status: 201 })
  } catch (error) {
    console.error('Add skill error:', error)
    return NextResponse.json({ error: 'Failed to add skill' }, { status: 500 })
  }
}
