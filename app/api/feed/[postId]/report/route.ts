// Report Post
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { addToModerationQueue } from '@/lib/moderation';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { postId } = await params;
  const { reason, details } = await req.json();

  if (!reason) {
    return NextResponse.json(
        { error: 'Reason required' },
        { status: 400 });
  }

  const validReasons = ['spam', 'harassment', 'hate_speech', 'false_information', 'inappropriate', 'other'];
  if (!validReasons.includes(reason)) {
    return NextResponse.json(
        { error: 'Invalid reason' },
        { status: 400 });
  }

  // Check if post exists
  const post = await prisma.post.findUnique({
    where: { id: postId }
  });

  if (!post) {
    return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 });
  }

  // Check if user already reported this post
  const existingReport = await prisma.report.findFirst({
    where: {
      contentId: postId,
      contentType: 'post',
      reporterId: session.user.id,
      status: 'PENDING'
    }
  });

  if (existingReport) {
    return NextResponse.json({ message: 'You have already reported this post' });
  }

  // Create report
  const report = await prisma.report.create({
    data: {
      id: crypto.randomUUID(),
      reporterId: session.user.id,
      reportedUserId: post.authorId,
      contentId: postId,
      contentType: 'post',
      reason,
      description: details,
      status: 'PENDING'
    }
  });

  // Add to moderation queue
  const priority = reason === 'hate_speech' || reason === 'harassment' ? 'critical' : 'high';
  await addToModerationQueue(report.id, 'post', postId, priority);

  return NextResponse.json({ success: true, reportId: report.id });
}
