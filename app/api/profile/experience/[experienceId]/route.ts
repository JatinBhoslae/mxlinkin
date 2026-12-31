import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// DELETE /api/profile/experience/[experienceId] - delete experience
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
      select: { profileId: true }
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
      select: { profileId: true }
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

    const updated = await prisma.experience.update({
      where: { id: experienceId },

      data: {
        ...(body.title && { title: body.title }),
        ...(body.location !== undefined && { location: body.location }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.employmentType !== undefined && { employmentType: body.employmentType }),
        ...(body.startDate && { startDate: new Date(body.startDate) }),
        ...(body.endDate && { endDate: new Date(body.endDate) }),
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
