import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/jobs/[jobId] - get job details
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await params

    const job = await prisma.job.findUnique({
      where: { id: jobId },

      select: {
        id: true,
        company: true,
        location: true,
        employmentType: true,
        jobType: true,
        description: true,
        requirements: true,
        salaryMin: true,
        salaryMax: true,
        salaryCurrency: true,
        requiredSkills: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        poster: { select: { id: true, name: true, image: true, email: true } },
        _count: { select: { applications: true } }
      }
    })

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 })
    }

    return NextResponse.json(job)
  } catch (error) {
    console.error('Job fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch job' },
        { status: 500 })
  }
}

// PATCH /api/jobs/[jobId] - update job details
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId } = await params

    // Check if user is the job poster
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { posterId: true, status: true }
    })

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 })
    }

    if (job.posterId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    const body = await req.json()
    const {
      title,
      company,
      location,
      employmentType,
      jobType,
      description,
      requirements,
      salaryMin,
      salaryMax,
      salaryCurrency,
      requiredSkills,
      status
    } = body

    const updateData: Record<string, unknown> = {}

    if (title !== undefined) updateData.title = title
    if (company !== undefined) updateData.company = company
    if (location !== undefined) updateData.location = location
    if (employmentType !== undefined) updateData.employmentType = employmentType
    if (jobType !== undefined) updateData.jobType = jobType
    if (description !== undefined) updateData.description = description
    if (requirements !== undefined) updateData.requirements = requirements
    if (salaryMin !== undefined) updateData.salaryMin = salaryMin
    if (salaryMax !== undefined) updateData.salaryMax = salaryMax
    if (salaryCurrency !== undefined) updateData.salaryCurrency = salaryCurrency
    if (requiredSkills !== undefined) updateData.requiredSkills = requiredSkills

    // Only allow status change to CLOSED
    if (status && status === 'CLOSED') {
      updateData.status = 'CLOSED'
      updateData.closedAt = new Date()
    }

    const updatedJob = await prisma.job.update({
      where: { id: jobId },

      data: updateData,
      select: {
        title: true,
        company: true,
        location: true,
        employmentType: true,
        jobType: true,
        description: true,
        requirements: true,
        salaryMin: true,
        salaryMax: true,
        salaryCurrency: true,
        requiredSkills: true,
        status: true,
        createdAt: true,
        updatedAt: true
      }
    })

    return NextResponse.json(updatedJob)
  } catch (error) {
    console.error('Job update error:', error)
    return NextResponse.json(
        { error: 'Failed to update job' },
        { status: 500 })
  }
}

// DELETE /api/jobs/[jobId] - delete job (only drafts/open jobs)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId } = await params

    // Check if user is the job poster
    const job = await prisma.job.findUnique({
      where: { id: jobId },

      select: { posterId: true, status: true, _count: { select: { applications: true } } }
    })

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 })
    }

    if (job.posterId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    // Can't delete if it has applications
    if (job._count.applications > 0) {
      return NextResponse.json(
        { error: 'Cannot delete job with applications. Close the job instead.' },
        { status: 400 }
      )
    }

    await prisma.job.delete({
      where: { id: jobId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Job delete error:', error)
    return NextResponse.json(
        { error: 'Failed to delete job' },
        { status: 500 })
  }
}
