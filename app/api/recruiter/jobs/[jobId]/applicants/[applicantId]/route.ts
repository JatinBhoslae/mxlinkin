import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

function fromAppStatus(status: string): 'APPLIED' | 'REVIEWED' | 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN' {
  switch (status) {
    case 'screening':
      return 'REVIEWED'
    case 'interview':
      return 'SHORTLISTED'
    case 'offer':
      return 'ACCEPTED'
    case 'rejected':
      return 'REJECTED'
    case 'withdrawn':
      return 'WITHDRAWN'
    default:
      return 'APPLIED'
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string; applicantId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { jobId, applicantId } = await params
  const body = await req.json().catch(() => ({}))

  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { posterId: true } })
  if (!job || job.posterId !== session.user.id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicantId },
    data: {
      status: fromAppStatus(String(body.status || 'applied')),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: { select: { headline: true, location: true } },
        },
      },
    },
  })

  return NextResponse.json({
    id: updated.id,
    userId: updated.userId,
    name: updated.user.name || 'Candidate',
    profileImage: updated.user.image,
    headline: updated.user.profile?.headline,
    location: updated.user.profile?.location,
    status: String(body.status || 'applied'),
  })
}
