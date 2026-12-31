// Post Scheduling - Create and schedule posts for future publishing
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

  const { content, visibility, scheduledFor, media, hashtags } = await req.json();

  if (!content) {
    return NextResponse.json(
        { error: 'Content required' },
        { status: 400 });
  }

  if (!scheduledFor) {
    return NextResponse.json(
        { error: 'Scheduled time required' },
        { status: 400 });
  }

  const scheduledDate = new Date(scheduledFor);
  if (scheduledDate <= new Date()) {
    return NextResponse.json(
        { error: 'Scheduled time must be in the future' },
        { status: 400 });
  }

  const scheduledPost = await prisma.scheduledPost.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      content,
      visibility: visibility || 'PUBLIC',
      scheduledFor: scheduledDate,
      media: media || [],
      hashtags: hashtags || [],
      status: 'SCHEDULED'
    }
  });

  return NextResponse.json(scheduledPost);
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || 'SCHEDULED';

  const scheduledPosts = await prisma.scheduledPost.findMany({
    where: {
      userId: session.user.id,
      status
    },

    orderBy: { scheduledFor: 'asc' }
  });

  return NextResponse.json(scheduledPosts);
}
