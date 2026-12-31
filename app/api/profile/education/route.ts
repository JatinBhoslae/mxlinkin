// QA remediation: education dates and existing-record editing.
import { validDateRange } from '@/lib/qa-validation'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/profile/education - add education
// QA remediation (POST): education dates and existing-record editing.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { school, degree, fieldOfStudy, startDate, endDate, grade, activities } = body

    if (!school) {
      return NextResponse.json(
        { error: 'School name is required' },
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

    if (!validDateRange(startDate, endDate)) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const education = await prisma.education.create({
      data: {
        profileId: profile.id,
        school,
        degree,
        fieldOfStudy,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        grade,
        activities
      }
    })

    return NextResponse.json(education, { status: 201 })
  } catch (error) {
    console.error('Create education error:', error)
    return NextResponse.json(
        { error: 'Failed to create education' },
        { status: 500 })
  }
}

// GET /api/profile/education?userId=... - get user education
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

    const educations = await prisma.education.findMany({
      where: { profileId: profile.id },

      orderBy: { startDate: 'desc' }
    })

    return NextResponse.json(educations)
  } catch (error) {
    console.error('Get education error:', error)
    return NextResponse.json(
        { error: 'Failed to load education' },
        { status: 500 })
  }
}
