// QA remediation: experience dates, suggestions and existing-record editing.
import { validDateRange } from '@/lib/qa-validation'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/profile/experience - add experience
// QA remediation (POST): experience dates, suggestions and existing-record editing.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { title, company, location, description, employmentType, startDate, endDate, isCurrent } = body

    if (!title || !company || !startDate) {
      return NextResponse.json(
        { error: 'Missing required fields' },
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

    if (!validDateRange(startDate, isCurrent ? null : endDate)) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const experience = await prisma.experience.create({
      data: {
        profileId: profile.id,
        title,
        company,
        location,
        description,
        employmentType,
        startDate: new Date(startDate),
        endDate: !isCurrent && endDate ? new Date(endDate) : null,
        isCurrent: isCurrent || false
      }
    })

    return NextResponse.json(experience, { status: 201 })
  } catch (error) {
    console.error('Create experience error:', error)
    return NextResponse.json(
        { error: 'Failed to create experience' },
        { status: 500 })
  }
}

// GET /api/profile/experience?userId=... - get user experiences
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

    const experiences = await prisma.experience.findMany({
      where: { profileId: profile.id },

      orderBy: { startDate: 'desc' }
    })

    return NextResponse.json(experiences)
  } catch (error) {
    console.error('Get experiences error:', error)
    return NextResponse.json(
        { error: 'Failed to load experiences' },
        { status: 500 })
  }
}
