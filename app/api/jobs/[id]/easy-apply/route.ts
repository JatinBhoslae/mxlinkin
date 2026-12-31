export const runtime = 'nodejs'

// Easy Apply Feature
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: jobId } = await params;
  // Note: request body (coverLetter, resumeId) accepted for future schema expansion

  // Check if job exists and supports easy apply
  const job = await prisma.companyJob.findUnique({
    where: { id: jobId }
  });

  if (!job) {
    return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 });
  }

  // Check if already applied
  const existing = await prisma.jobApplication.findFirst({
    where: {
      jobId,
      userId: session.user.id
    }
  });

  if (existing) {
    return NextResponse.json(
        { error: 'Already applied to this job' },
        { status: 400 });
  }

  // Create application
  const application = await prisma.jobApplication.create({
    data: {
      id: crypto.randomUUID(),
      jobId,
      userId: session.user.id,
      status: 'APPLIED'
    }
  });

  // Send notification to company admins about the new application
  try {
    const companyAdmin = await prisma.companyAdmin.findFirst({
      where: { companyId: job.companyId },
      select: { userId: true },
    })
    if (companyAdmin) {
      await prisma.notification.create({
        data: {
          userId: companyAdmin.userId,
          type: 'APPLICATION_REVIEWED',
          data: {
            title: 'New application received',
            message: `Someone applied to ${job.title}`,
            actionUrl: `/recruiter/applications/${application.id}`,
            applicationId: application.id,
            jobId,
          },
        },
      })
    }
  } catch (notifError) {
    console.error('Failed to send application notification:', notifError)
  }

  return NextResponse.json({
    success: true,
    application,
    message: 'Application submitted successfully!'
  });
}
