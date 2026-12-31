import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

function toAppStatus(status: string): 'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'withdrawn' {
  switch (status) {
    case 'REVIEWED':
      return 'screening'
    case 'SHORTLISTED':
      return 'interview'
    case 'ACCEPTED':
      return 'offer'
    case 'REJECTED':
      return 'rejected'
    case 'WITHDRAWN':
      return 'withdrawn'
    default:
      return 'applied'
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { jobId } = await params
  const job = await prisma.job.findUnique({ where: { id: jobId }, select: { posterId: true } })
  if (!job || job.posterId !== session.user.id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
  }

  const applications = await prisma.jobApplication.findMany({
    where: { jobId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              headline: true,
              location: true,
              skills: { select: { name: true }, take: 10 },
            },
          },
        },
      },
    },
    orderBy: { appliedAt: 'desc' },
  })

  return NextResponse.json(
    applications.map((application) => ({
      id: application.id,
      userId: application.userId,
      name: application.user.name || 'Candidate',
      profileImage: application.user.image,
      headline: application.user.profile?.headline,
      location: application.user.profile?.location,
      status: toAppStatus(application.status),
      matchScore: 0,
      skills: application.user.profile?.skills?.map((skill) => skill.name) ?? [],
      appliedAt: application.appliedAt,
    }))
  )
}
