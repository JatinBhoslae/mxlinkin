// Group Announcements (pinned posts)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { groupId } = await params;
  const { title, content, isPinned } = await req.json();

  if (!title || !content) {
    return NextResponse.json(
        { error: 'Title and content required' },
        { status: 400 });
  }

  // Check if user is group admin
  const membership = await prisma.groupMember.findFirst({
    where: {
      groupId,
      userId: session.user.id,
      role: { in: ['ADMIN', 'OWNER'] }
    }
  });

  if (!membership) {
    return NextResponse.json(
        { error: 'Must be admin to create announcements' },
        { status: 403 });
  }

  const announcement = await prisma.groupAnnouncement.create({
    data: {
      id: crypto.randomUUID(),
      groupId,
      userId: session.user.id,
      title,
      content,
      isPinned: isPinned || false
    }
  });

  return NextResponse.json(announcement);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const { groupId } = await params;

  const announcements = await prisma.groupAnnouncement.findMany({
    where: { groupId },

    orderBy: [
      { isPinned: 'desc' }
    ],
    include: {
      user: {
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
      }
    }
  });

  return NextResponse.json(announcements);
}
