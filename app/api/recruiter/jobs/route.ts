import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

function mapStatus(status: string): 'active' | 'paused' | 'closed' | 'draft' {
  if (status === 'DRAFT') return 'draft'
  if (status === 'CLOSED' || status === 'FILLED') return 'closed'
  return 'active'
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const jobs = await prisma.job.findMany({
    where: { posterId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { applications: true } },
    },
  })

  return NextResponse.json(
    jobs.map((job) => ({
      id: job.id,
      title: job.title,
      companyName: job.company,
      location: job.location,
      description: job.description,
      requirements: job.requirements,
      salaryRange:
        job.salaryMin != null || job.salaryMax != null
          ? `${job.salaryCurrency ?? 'USD'} ${job.salaryMin ?? 0} - ${job.salaryMax ?? 0}`
          : null,
      status: mapStatus(job.status),
      applicantsCount: job._count.applications,
      viewsCount: 0,
      newApplicantsCount: 0,
      postedAt: job.createdAt,
      closesAt: job.closedAt,
      skills: job.requiredSkills,
      isRemote: job.jobType === 'REMOTE',
      employmentType: job.employmentType,
    }))
  )
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  if (!body?.title || !body?.companyName) {
    return NextResponse.json({ error: 'title and companyName are required' }, { status: 400 })
  }

  const job = await prisma.job.create({
    data: {
      posterId: session.user.id,
      title: body.title,
      company: body.companyName,
      location: body.location || null,
      description: body.description || null,
      requirements: body.requirements || null,
      requiredSkills: Array.isArray(body.skills) ? body.skills : [],
      employmentType: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'].includes(body.employmentType)
        ? body.employmentType
        : 'FULL_TIME',
      jobType: body.isRemote ? 'REMOTE' : 'ONSITE',
      status: 'OPEN',
    },
  })

  return NextResponse.json(
    {
      id: job.id,
      title: job.title,
      companyName: job.company,
      location: job.location,
      description: job.description,
      requirements: job.requirements,
      status: 'active',
      applicantsCount: 0,
      viewsCount: 0,
      newApplicantsCount: 0,
      postedAt: job.createdAt,
      skills: job.requiredSkills,
      isRemote: job.jobType === 'REMOTE',
      employmentType: job.employmentType,
    },
    { status: 201 }
  )
}
