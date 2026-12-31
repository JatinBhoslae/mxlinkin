// Update interview status and details
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ interviewId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { interviewId } = await params;
  const { status, feedback, rating, scheduledDate, location, virtualLink } = await req.json();

  const interview = await prisma.interview.findUnique({
    where: { id: interviewId }
  });

  if (!interview) {
    return NextResponse.json(
        { error: 'Interview not found' },
        { status: 404 });
  }

  // Only recruiter or candidate can update
  if (interview.recruiterId !== session.user.id && interview.candidateId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  const updateData: any = {};
  if (status) updateData.status = status;
  if (feedback && interview.recruiterId === session.user.id) updateData.feedback = feedback;
  if (rating && interview.recruiterId === session.user.id) updateData.rating = rating;
  if (scheduledDate && interview.recruiterId === session.user.id) updateData.scheduledDate = new Date(scheduledDate);
  if (location && interview.recruiterId === session.user.id) updateData.location = location;
  if (virtualLink && interview.recruiterId === session.user.id) updateData.virtualLink = virtualLink;

  const updated = await prisma.interview.update({
    where: { id: interviewId },

    data: updateData
  });

  // Notify candidate if status changed
  if (status && interview.candidateId !== session.user.id) {
    await prisma.notification.create({
      data: {
        id: crypto.randomUUID(),
        userId: interview.candidateId,
        type: 'APPLICATION_REVIEWED',
         data: {
          interviewId,
          status
        }
      }
    });
  }

  return NextResponse.json(updated);
}
