// Sponsored Jobs API - Promote job listings
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createSponsoredJobSchema = z.object({
  jobId: z.string(),
  companyId: z.string(),
  budget: z.number().positive(),
  dailyBudget: z.number().positive().optional(),
  targetAudience: z.string().optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createSponsoredJobSchema.parse(body);

    // Verify job exists
    const job = await prisma.job.findUnique({
      where: { id: data.jobId }
    });

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 });
    }

    // Verify company exists
    const company = await prisma.company.findUnique({
      where: { id: data.companyId }
    });

    if (!company) {
      return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 });
    }

    // Check if user is company admin (simplified - should check company membership)
    const sponsoredJob = await prisma.sponsoredJob.create({
      data: {
        jobId: data.jobId,
        companyId: data.companyId,
        budget: data.budget,
        dailyBudget: data.dailyBudget,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        isActive: true
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            location: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      sponsoredJob
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating sponsored job:', error);
    return NextResponse.json(
        { error: 'Failed to create sponsored job' },
        { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const companyId = searchParams.get('companyId');
    const active = searchParams.get('active') === 'true';

    const where: any = {};
    if (companyId) where.companyId = companyId;
    if (active) where.isActive = true;

    const sponsoredJobs = await prisma.sponsoredJob.findMany({
      where,
      include: {
        job: {
          select: {
            id: true,
            title: true,
            location: true,
            salaryMin: true,
            salaryMax: true,
            salaryCurrency: true
          }
        },
        company: {
          select: {
            id: true,
            name: true,
            logoUrl: true
          }
        }
      },

      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ 
      success: true, 
      sponsoredJobs 
    });
  } catch (error) {
    console.error('Error fetching sponsored jobs:', error);
    return NextResponse.json(
        { error: 'Failed to fetch sponsored jobs' },
        { status: 500 });
  }
}
