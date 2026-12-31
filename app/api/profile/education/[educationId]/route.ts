// QA remediation: education dates and existing-record editing.
import { validDateRange } from '@/lib/qa-validation'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// DELETE /api/profile/education/[educationId] - delete education
// QA remediation (DELETE): education dates and existing-record editing.
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ educationId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { educationId } = await params

    const education = await prisma.education.findUnique({
      where: { id: educationId },
      select: { profileId: true, startDate: true, endDate: true }
    })

    if (!education) {
      return NextResponse.json(
        { error: 'Education not found' },
        { status: 404 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id }
    })

    if (education.profileId !== profile?.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    await prisma.education.delete({
      where: { id: educationId }
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Delete education error:', error)
    return NextResponse.json(
        { error: 'Failed to delete education' },
        { status: 500 })
  }
}

// PATCH /api/profile/education/[educationId] - update education
// QA remediation (PATCH): education dates and existing-record editing.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ educationId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { educationId } = await params

    const education = await prisma.education.findUnique({
      where: { id: educationId },
      select: { profileId: true, startDate: true, endDate: true }
    })

    if (!education) {
      return NextResponse.json(
        { error: 'Education not found' },
        { status: 404 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id }
    })

    if (education.profileId !== profile?.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    if (!validDateRange(body.startDate === undefined ? education.startDate : body.startDate, (body.endDate === undefined ? education.endDate : body.endDate))) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const updated = await prisma.education.update({
      where: { id: educationId },

      data: {
        ...(body.school && { school: body.school }),
        ...(body.degree !== undefined && { degree: body.degree }),
        ...(body.fieldOfStudy !== undefined && { fieldOfStudy: body.fieldOfStudy }),
        ...(body.startDate !== undefined && { startDate: body.startDate ? new Date(body.startDate) : null }),
        ...(body.endDate !== undefined && { endDate: body.endDate ? new Date(body.endDate) : null }),
        ...(body.grade !== undefined && { grade: body.grade }),
        ...(body.activities !== undefined && { activities: body.activities })
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update education error:', error)
    return NextResponse.json(
        { error: 'Failed to update education' },
        { status: 500 })
  }
}
