import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import { ApplicationStatus, NotificationType } from '@prisma/client'
import type { Prisma } from '@prisma/client'

// PATCH /api/jobs/[jobId]/applications/[applicationId] - update application status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; applicationId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId, applicationId } = await params
    const body = await req.json()
    const { status } = body

    // Validate status
    const validStatuses = [
      'REVIEWED',
      'SHORTLISTED',
      'REJECTED',
      'ACCEPTED',
    ]
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status. Must be one of: REVIEWED, SHORTLISTED, REJECTED, ACCEPTED' },
        { status: 400 }
      )
    }

    // Verify job ownership
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { posterId: true }
    })

    if (!job || job.posterId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Verify application exists and belongs to this job
    const application = await prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true
              }
            }
          }
        },
        job: {
          select: {
            id: true,
            title: true
          }
        }
      }
    })

    if (!application || application.jobId !== jobId) {
      return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 })
    }

    // Update application status
    const updatedApplication = await prisma.jobApplication.update({
      where: { id: applicationId },
      data: { status: status as ApplicationStatus },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true
              }
            }
          }
        },
        job: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    // Create notification for applicant based on status
    let notificationType: NotificationType | null = null
    let notificationData: Prisma.InputJsonValue | null = null

    switch (status) {
      case 'REVIEWED':
        notificationType = 'APPLICATION_REVIEWED'
        notificationData = {
          jobId,
          applicationId,
          message: `Your application for ${updatedApplication.job.title} has been reviewed`
        }
        break
      case 'SHORTLISTED':
        notificationType = 'APPLICATION_SHORTLISTED'
        notificationData = {
          jobId,
          applicationId,
          message: `Congratulations! You've been shortlisted for ${updatedApplication.job.title}`
        }
        break
      case 'ACCEPTED':
        notificationType = 'APPLICATION_ACCEPTED'
        notificationData = {
          jobId,
          applicationId,
          message: `Great news! Your application for ${updatedApplication.job.title} has been accepted`
        }
        break
      case 'REJECTED':
        notificationType = 'APPLICATION_REJECTED'
        notificationData = {
          jobId,
          applicationId,
          message: `Thank you for your interest in ${updatedApplication.job.title}`
        }
        break
    }

    if (notificationType) {
      await prisma.notification.create({
        data: {
          userId: application.user.id,
          type: notificationType,
          data: notificationData ?? undefined
        }
      })
    }

    return NextResponse.json(updatedApplication)
  } catch (error) {
    console.error('Update application status error:', error)
    return NextResponse.json(
        { error: 'Failed to update application status' },
        { status: 500 }
      )
  }
}

// DELETE /api/jobs/[jobId]/applications/[applicationId] - delete application (allow applicant to withdraw)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; applicationId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId, applicationId } = await params

    const application = await prisma.jobApplication.findUnique({
      where: { id: applicationId },
      select: { userId: true, jobId: true }
    })

    if (!application) {
      return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 })
    }

    if (application.jobId !== jobId) {
      return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 })
    }

    // Allow deletion by applicant or job poster,
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { posterId: true }
    })

    const isApplicant = application.userId === session.user.id
    const isJobPoster = job?.posterId === session.user.id

    if (!isApplicant && !isJobPoster) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    await prisma.jobApplication.delete({
      where: { id: applicationId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete application error:', error)
    return NextResponse.json(
        { error: 'Failed to delete application' },
        { status: 500 })
  }
}
