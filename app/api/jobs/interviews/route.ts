// Interview Scheduling - Calendar integration for job interviews
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const {
    applicationId,
    candidateId,
    interviewType,
    scheduledDate,
    duration,
    location,
    virtualLink,
    interviewers,
    notes
  } = await req.json();

  if (!applicationId || !scheduledDate) {
    return NextResponse.json(
        { error: 'Application ID and scheduled date required' },
        { status: 400 });
  }

  // Verify user is the job poster or recruiter
  const application = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    include: {
      job: {
      }
    }
  });

  if (!application) {
    return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 });
  }

  if (application.job.posterId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  const interview = await prisma.interview.create({
    data: {
      id: crypto.randomUUID(),
      applicationId,
      candidateId: candidateId || application.userId,
      recruiterId: session.user.id,
      interviewType: interviewType || 'PHONE',
      scheduledDate: new Date(scheduledDate),
      duration: duration || 60,
      location,
      virtualLink,
      interviewers: interviewers || [],
      notes,
      status: 'SCHEDULED'
    }
  });

  // Send notification to candidate
  await prisma.notification.create({
    data: {
      id: crypto.randomUUID(),
      userId: candidateId || application.userId,
      type: 'JOB_INVITE',
      data: {
        interviewId: interview.id,
        applicationId,
        interviewType
      }
    }
  });

  return NextResponse.json(interview);
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const applicationId = searchParams.get('applicationId');
  const status = searchParams.get('status');

  const where: any = {
    OR: [
      { candidateId: session.user.id },
      { recruiterId: session.user.id }
    ]
  };

  if (applicationId) where.applicationId = applicationId;
  if (status) where.status = status;

  const interviews = await prisma.interview.findMany({
    where,
    include: {
      application: {
        include: {
          job: {
            select: {
              title: true,
              company: true
            }
          }
        }
      },
      candidate: {
        select: {
          id: true,
          name: true,
          profile: {
            select: {
              photoUrl: true,
              headline: true
            }
          }
        }
      },
      recruiter: {
        select: {
          id: true,
          name: true
        }
      }
    },

    orderBy: { scheduledDate: 'asc' }
  });

  return NextResponse.json(interviews);
}
