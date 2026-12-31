// Salary Insights API - Submit and query anonymous salary data & job market insights
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'

const submitSalarySchema = z
  .object({
    jobTitle: z.string().min(1),
    companyId: z.string().uuid().optional(),
    location: z.string().min(1),
    yearsExperience: z.number().int().min(0).max(50),
    minSalary: z.number().positive(),
    maxSalary: z.number().positive(),
    currency: z.string().length(3).default('USD'),
    employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP']).optional(),
    educationLevel: z.enum(['HIGH_SCHOOL', 'BACHELORS', 'MASTERS', 'PHD', 'OTHER']).optional(),
    benefits: z.array(z.string()).optional(),
  })
  .refine((data) => data.maxSalary >= data.minSalary, {
    message: 'maxSalary must be greater than or equal to minSalary',
    path: ['maxSalary'],
  })

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const data = submitSalarySchema.parse(body)

    const salaryInsight = await prisma.salaryInsight.create({
      data: {
        submittedBy: session.user.id,
        jobTitle: data.jobTitle,
        companyId: data.companyId,
        location: data.location,
        yearsExperience: data.yearsExperience,
        minSalary: data.minSalary,
        maxSalary: data.maxSalary,
        currency: data.currency,
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Salary data submitted successfully',
        id: salaryInsight.id,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      )
    }
    console.error('Error submitting salary insight:', error)
    return NextResponse.json(
      { error: 'Failed to submit salary data' },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const jobTitle = (searchParams.get('jobTitle') || '').trim()
    const location = (searchParams.get('location') || '').trim()
    const minExperience = parseInt(searchParams.get('minExperience') || '0', 10)
    const maxExperience = parseInt(searchParams.get('maxExperience') || '50', 10)
    const currency = searchParams.get('currency') || 'USD'

    // 1. Query SalaryInsight submissions
    const salaryWhere: Prisma.SalaryInsightWhereInput = {
      currency,
      yearsExperience: {
        gte: minExperience,
        lte: maxExperience,
      },
    }

    if (jobTitle) {
      salaryWhere.jobTitle = { contains: jobTitle, mode: 'insensitive' }
    }
    if (location) {
      salaryWhere.location = { contains: location, mode: 'insensitive' }
    }

    const [rawInsights, aggregates] = await Promise.all([
      prisma.salaryInsight.findMany({
        where: salaryWhere,
        select: {
          id: true,
          jobTitle: true,
          location: true,
          yearsExperience: true,
          minSalary: true,
          maxSalary: true,
          currency: true,
          createdAt: true,
          company: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.salaryInsight.aggregate({
        where: salaryWhere,
        _avg: { minSalary: true, maxSalary: true, yearsExperience: true },
        _min: { minSalary: true, maxSalary: true },
        _max: { minSalary: true, maxSalary: true },
        _count: true,
      }),
    ])

    // 2. Query Job Market Insights (Open jobs, past 7 days, companies in demand, hiring posters)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const jobWhere: Prisma.JobWhereInput = {
      status: 'OPEN',
    }
    if (jobTitle) {
      jobWhere.title = { contains: jobTitle, mode: 'insensitive' }
    }
    if (location) {
      jobWhere.location = { contains: location, mode: 'insensitive' }
    }

    const [past7DaysJobCount, totalJobCount, matchingJobs] = await Promise.all([
      prisma.job.count({
        where: {
          ...jobWhere,
          createdAt: { gte: sevenDaysAgo },
        },
      }),
      prisma.job.count({
        where: jobWhere,
      }),
      prisma.job.findMany({
        where: jobWhere,
        select: {
          id: true,
          title: true,
          company: true,
          location: true,
          salaryMin: true,
          salaryMax: true,
          salaryCurrency: true,
          createdAt: true,
          poster: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: {
                  headline: true,
                  company: true,
                  location: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ])

    // Group matching jobs by company
    const companyJobMap = new Map<string, { count: number; locations: Set<string> }>()
    matchingJobs.forEach((j) => {
      if (j.company) {
        const existing = companyJobMap.get(j.company) || {
          count: 0,
          locations: new Set<string>(),
        }
        existing.count += 1
        if (j.location) existing.locations.add(j.location)
        companyJobMap.set(j.company, existing)
      }
    })

    const companyNames = Array.from(companyJobMap.keys())
    const companiesFromDb =
      companyNames.length > 0
        ? await prisma.company.findMany({
            where: {
              name: { in: companyNames, mode: 'insensitive' },
            },
            select: { id: true, name: true, logoUrl: true },
          })
        : []

    const companiesInDemand = Array.from(companyJobMap.entries())
      .map(([compName, data]) => {
        const matched = companiesFromDb.find(
          (c) => c.name.toLowerCase() === compName.toLowerCase()
        )
        return {
          name: compName,
          logoUrl: matched?.logoUrl || null,
          activeJobCount: data.count,
          location: Array.from(data.locations)[0] || null,
        }
      })
      .sort((a, b) => b.activeJobCount - a.activeJobCount)

    // Deduplicate hiring posters (recruiters & hiring managers)
    const posterMap = new Map<
      string,
      {
        id: string
        name: string
        image: string | null
        headline: string | null
        company: string | null
        jobTitle: string
        location: string | null
      }
    >()

    matchingJobs.forEach((j) => {
      if (j.poster && !posterMap.has(j.poster.id)) {
        posterMap.set(j.poster.id, {
          id: j.poster.id,
          name: j.poster.name || 'Hiring Professional',
          image: j.poster.image,
          headline: j.poster.profile?.headline || `Hiring for ${j.title}`,
          company: j.poster.profile?.company || j.company,
          jobTitle: j.title,
          location: j.location,
        })
      }
    })

    const hiringPosters = Array.from(posterMap.values())

    // 3. Consolidated Real Salary Data
    // Combine SalaryInsight submissions and Job postings that have real salaryMin/salaryMax
    const jobsWithSalary = matchingJobs.filter((j) => j.salaryMin || j.salaryMax)

    // Company-wise salary information
    interface CompanySalaryItem {
      company: string
      role: string
      location: string
      baseSalary: { min: number; max: number; median: number }
      totalComp: { min: number; max: number; median: number }
      yearsExperience: string
      submissions: number
      logoUrl: string | null
    }

    const companySalariesMap = new Map<string, CompanySalaryItem>()

    // Add verified SalaryInsight items
    rawInsights.forEach((item) => {
      const compName = item.company?.name || 'Independent Member'
      const existing = companySalariesMap.get(compName)
      const median = Math.round((item.minSalary + item.maxSalary) / 2)

      if (existing) {
        existing.baseSalary.min = Math.min(existing.baseSalary.min, item.minSalary)
        existing.baseSalary.max = Math.max(existing.baseSalary.max, item.maxSalary)
        existing.baseSalary.median = Math.round(
          (existing.baseSalary.median + median) / 2
        )
        existing.totalComp.min = Math.min(existing.totalComp.min, item.minSalary)
        existing.totalComp.max = Math.max(existing.totalComp.max, item.maxSalary)
        existing.totalComp.median = Math.round(
          (existing.totalComp.median + median) / 2
        )
        existing.submissions += 1
      } else {
        companySalariesMap.set(compName, {
          company: compName,
          role: item.jobTitle,
          location: item.location,
          baseSalary: { min: item.minSalary, max: item.maxSalary, median },
          totalComp: { min: item.minSalary, max: item.maxSalary, median },
          yearsExperience: item.yearsExperience ? `${item.yearsExperience} yrs` : 'Verified',
          submissions: 1,
          logoUrl: item.company?.logoUrl || null,
        })
      }
    })

    // Also add real salaries from matching Job postings
    jobsWithSalary.forEach((job) => {
      const compName = job.company
      const min = job.salaryMin || job.salaryMax || 0
      const max = job.salaryMax || job.salaryMin || 0
      const median = Math.round((min + max) / 2)
      const existing = companySalariesMap.get(compName)

      if (existing) {
        existing.baseSalary.min = Math.min(existing.baseSalary.min, min)
        existing.baseSalary.max = Math.max(existing.baseSalary.max, max)
        existing.baseSalary.median = Math.round(
          (existing.baseSalary.median + median) / 2
        )
        existing.totalComp.min = Math.min(existing.totalComp.min, min)
        existing.totalComp.max = Math.max(existing.totalComp.max, max)
        existing.totalComp.median = Math.round(
          (existing.totalComp.median + median) / 2
        )
        existing.submissions += 1
      } else {
        const matchedComp = companiesFromDb.find(
          (c) => c.name.toLowerCase() === compName.toLowerCase()
        )
        companySalariesMap.set(compName, {
          company: compName,
          role: job.title,
          location: job.location || 'Various locations',
          baseSalary: { min, max, median },
          totalComp: { min, max, median },
          yearsExperience: 'Job Posting',
          submissions: 1,
          logoUrl: matchedComp?.logoUrl || null,
        })
      }
    })

    const companySalaries = Array.from(companySalariesMap.values()).sort(
      (a, b) => b.totalComp.median - a.totalComp.median
    )

    // Calculate overall statistics
    const totalDataPoints = aggregates._count + jobsWithSalary.length

    let calculatedAvgMedian = 0
    let calculatedHighest = 0
    let calculatedLowest = 0

    if (totalDataPoints > 0) {
      const allMedians: number[] = []
      const allMins: number[] = []
      const allMaxs: number[] = []

      rawInsights.forEach((i) => {
        allMedians.push((i.minSalary + i.maxSalary) / 2)
        allMins.push(i.minSalary)
        allMaxs.push(i.maxSalary)
      })

      jobsWithSalary.forEach((j) => {
        const min = j.salaryMin || j.salaryMax || 0
        const max = j.salaryMax || j.salaryMin || 0
        allMedians.push((min + max) / 2)
        allMins.push(min)
        allMaxs.push(max)
      })

      calculatedLowest = Math.min(...allMins)
      calculatedHighest = Math.max(...allMaxs)
      calculatedAvgMedian = Math.round(
        allMedians.reduce((a, b) => a + b, 0) / allMedians.length
      )
    }

    return NextResponse.json({
      success: true,
      total: totalDataPoints,
      statistics: {
        averageMedianSalary: calculatedAvgMedian,
        highestSalary: calculatedHighest,
        lowestSalary: calculatedLowest,
        dataPoints: totalDataPoints,
        currency,
      },
      companySalaries,
      marketInsights: {
        past7DaysJobCount,
        totalJobCount,
        companiesInDemand,
        hiringPosters,
      },
    })
  } catch (error) {
    console.error('Error fetching salary & career insights:', error)
    return NextResponse.json(
      { error: 'Failed to fetch salary data' },
      { status: 500 }
    )
  }
}
