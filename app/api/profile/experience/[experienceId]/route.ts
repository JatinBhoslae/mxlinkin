// QA remediation: experience dates, suggestions and existing-record editing.
import { validDateRange } from '@/lib/qa-validation'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// DELETE /api/profile/experience/[experienceId] - delete experience
// QA remediation (DELETE): experience dates, suggestions and existing-record editing.
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ experienceId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { experienceId } = await params

    const experience = await prisma.experience.findUnique({
      where: { id: experienceId },
      select: { profileId: true, startDate: true, endDate: true, isCurrent: true }
    })

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id }
    })

    if (experience.profileId !== profile?.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    await prisma.experience.delete({
      where: { id: experienceId }
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Delete experience error:', error)
    return NextResponse.json(
        { error: 'Failed to delete experience' },
        { status: 500 })
  }
}

// PATCH /api/profile/experience/[experienceId] - update experience
// QA remediation (PATCH): experience dates, suggestions and existing-record editing.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ experienceId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { experienceId } = await params

    const experience = await prisma.experience.findUnique({
      where: { id: experienceId },
      select: { profileId: true, startDate: true, endDate: true, isCurrent: true }
    })

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id }
    })

    if (experience.profileId !== profile?.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    if (!validDateRange(body.startDate === undefined ? experience.startDate : body.startDate, (body.isCurrent ?? experience.isCurrent) ? null : (body.endDate === undefined ? experience.endDate : body.endDate))) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const updated = await prisma.experience.update({
      where: { id: experienceId },

      data: {
        ...(body.title && { title: body.title }),
        ...(body.company && { company: body.company }),
        ...(body.location !== undefined && { location: body.location }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.employmentType !== undefined && { employmentType: body.employmentType }),
        ...(body.startDate && { startDate: new Date(body.startDate) }),
        ...((body.isCurrent ?? experience.isCurrent) ? { endDate: null } : body.endDate !== undefined ? { endDate: body.endDate ? new Date(body.endDate) : null } : {}),
        ...(body.isCurrent !== undefined && { isCurrent: body.isCurrent })
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update experience error:', error)
    return NextResponse.json(
        { error: 'Failed to update experience' },
        { status: 500 })
  }
}
