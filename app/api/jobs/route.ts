import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'

// GET /api/jobs - search and filter jobs
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    const location = (searchParams.get('location') || '').trim()
    const company = (searchParams.get('company') || '').trim()
    const postedWithin = searchParams.get('postedWithin')
    const employmentType = searchParams.get('employmentType')
    const jobType = searchParams.get('jobType')
    const salaryMin = searchParams.get('salaryMin')
    const salaryMax = searchParams.get('salaryMax')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const sort = searchParams.get('sort') || 'newest'

    const where: Prisma.JobWhereInput = {
      status: 'OPEN', // Only show open jobs
    }

    const andConditions: Prisma.JobWhereInput[] = []

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { company: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } }
      ]
    }

    if (location) {
      where.location = { contains: location, mode: 'insensitive' }
    }

    if (company) where.company = { equals: company, mode: 'insensitive' }
    const days = postedWithin === 'day' ? 1 : postedWithin === 'week' ? 7 : postedWithin === 'month' ? 30 : null
    if (days) where.createdAt = { gte: new Date(Date.now() - days * 86400000) }

    if (employmentType && ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'].includes(employmentType)) {
      where.employmentType = employmentType as 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP'
    }

    if (jobType && ['ONSITE', 'REMOTE', 'HYBRID'].includes(jobType)) {
      where.jobType = jobType as 'ONSITE' | 'REMOTE' | 'HYBRID'
    }

    if (salaryMin) {
      andConditions.push({ salaryMax: { gte: parseInt(salaryMin) } })
    }
    if (salaryMax) {
      andConditions.push({ salaryMin: { lte: parseInt(salaryMax) } })
    }

    if (andConditions.length > 0) {
      where.AND = andConditions
    }

    const orderBy: Prisma.JobOrderByWithRelationInput =
      sort === 'oldest'
        ? { createdAt: 'asc' }
        : sort === 'company'
          ? { company: 'asc' }
          : { createdAt: 'desc' }

    const [jobs, total, companies] = await Promise.all([
      prisma.job.findMany({
        where,
        select: {
          id: true,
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
          createdAt: true,
          poster: { select: { id: true, name: true, image: true } },
          _count: { select: { applications: true } }
        },

        orderBy,
        skip: Math.max(0, offset),
        take: Math.max(1, Math.min(limit, 50))
      }),
      prisma.job.count({ where }),
      prisma.job.findMany({ where: { status: 'OPEN' }, select: { company: true }, distinct: ['company'], orderBy: { company: 'asc' } }),
    ])

    // Get user's application status if logged in
    const userApplications = session?.user?.id
      ? await prisma.jobApplication.findMany({
          where: {
            userId: session.user.id,
            jobId: { in: jobs.map((j) => j.id) }
          }
        })
      : []

    const applicationMap = userApplications.reduce(
      (acc, app) => {
        acc[app.jobId] = app.status
        return acc
      }, {} as Record<string, string>
    )

    const mapped = jobs.map((j) => ({
      ...j,
      applicationCount: j._count.applications,
      userApplicationStatus: applicationMap[j.id] || null
    }))

    return NextResponse.json({ jobs: mapped, total, limit, offset, companies: companies.map(item => item.company).filter(Boolean) })
  } catch (error) {
    console.error('Job search error:', error)
    return NextResponse.json(
        { error: 'Failed to search jobs' },
        { status: 500 })
  }
}

// POST /api/jobs - post a new job
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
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
      requiredSkills
    } = body

    if (!title || !company || !employmentType || !jobType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 })
    }

    const job = await prisma.job.create({
      data: {
        title,
        company,
        location: location || null,
        employmentType,
        jobType,
        description: description || null,
        requirements: requirements || null,
        salaryMin: salaryMin || null,
        salaryMax: salaryMax || null,
        salaryCurrency: salaryCurrency || 'USD',
        requiredSkills: requiredSkills || [],
        posterId: session.user.id,
        status: 'OPEN'
      },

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
        createdAt: true,
        poster: { select: { id: true, name: true, image: true } }
      }
    })

    return NextResponse.json(job, { status: 201 })
  } catch (error) {
    console.error('Job posting error:', error)
    return NextResponse.json(
        { error: 'Failed to post job' },
        { status: 500 })
  }
}
