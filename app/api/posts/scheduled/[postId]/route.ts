// Manage individual scheduled post
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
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

  const scheduledPost = await prisma.scheduledPost.findUnique({
    where: { id: postId }
  });

  if (!scheduledPost) {
    return NextResponse.json(
        { error: 'Scheduled post not found' },
        { status: 404 });
  }

  if (scheduledPost.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  return NextResponse.json(scheduledPost);
}

export async function PATCH(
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
  const { content, visibility, scheduledFor } = await req.json();

  const scheduledPost = await prisma.scheduledPost.findUnique({
    where: { id: postId }
  });

  if (!scheduledPost) {
    return NextResponse.json(
        { error: 'Scheduled post not found' },
        { status: 404 });
  }

  if (scheduledPost.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  if (scheduledPost.status === 'PUBLISHED') {
    return NextResponse.json(
        { error: 'Cannot edit published post' },
        { status: 400 });
  }

  const updateData: any = {};
  if (content) updateData.content = content;
  if (visibility) updateData.visibility = visibility;
  if (scheduledFor) {
    const newDate = new Date(scheduledFor);
    if (newDate <= new Date()) {
      return NextResponse.json(
        { error: 'Scheduled time must be in the future' },
        { status: 400 });
    }
    updateData.scheduledFor = newDate;
  }

  const updated = await prisma.scheduledPost.update({
    where: { id: postId },

    data: updateData
  });

  return NextResponse.json(updated);
}

export async function DELETE(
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

  const scheduledPost = await prisma.scheduledPost.findUnique({
    where: { id: postId }
  });

  if (!scheduledPost) {
    return NextResponse.json(
        { error: 'Scheduled post not found' },
        { status: 404 });
  }

  if (scheduledPost.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  await prisma.scheduledPost.delete({
    where: { id: postId }
  });

  return NextResponse.json({ success: true });
}
