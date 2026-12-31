// Smart Notification Prioritization
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  // Get all unread notifications
  const notifications = await prisma.notification.findMany({
    where: {
      userId: session.user.id,
      read: false
    },

    orderBy: { createdAt: 'desc' }
  });

  // Prioritize notifications based on type and metadata
  const prioritized = notifications.map(notif => {
    let priority = 0;
    let category = 'general';

    switch (notif.type) {
      case 'CONNECTION_ACCEPTED':
        priority = 7;
        category = 'network';
        break;
      case 'CONNECTION_REQUEST':
        priority = 8;
        category = 'network';
        break;
      case 'JOB_INVITE':
        priority = 10;
        category = 'jobs';
        break;
      case 'APPLICATION_ACCEPTED':
        priority = 10;
        category = 'jobs';
        break;
      case 'APPLICATION_REVIEWED':
        priority = 9;
        category = 'jobs';
        break;
      case 'APPLICATION_SHORTLISTED':
        priority = 9;
        category = 'jobs';
        break;
      case 'NEW_MESSAGE':
        priority = 8;
        category = 'messages';
        break;
      case 'NEW_COMMENT':
        priority = 6;
        category = 'engagement';
        break;
      case 'NEW_REACTION':
        priority = 5;
        category = 'engagement';
        break;
      case 'COURSE_COMPLETED':
        priority = 7;
        category = 'learning';
        break;
      case 'GROUP_REQUEST_APPROVED':
        priority = 7;
        category = 'groups';
        break;
      default:
        priority = 3;
    }

    return {
      ...notif,
      priority,
      category
    };
  });

  // Sort by priority (high to low) and then by date
  const sorted = prioritized.sort((a, b) => {
    if (b.priority !== a.priority) {
      return b.priority - a.priority;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Group by category
  const grouped = sorted.reduce((acc, notif) => {
    if (!acc[notif.category]) {
      acc[notif.category] = [];
    }
    acc[notif.category].push(notif);
    return acc;
  }, {} as Record<string, typeof sorted>);

  return NextResponse.json({
    all: sorted,
    byCategory: grouped,
    counts: {
      total: sorted.length,
      highPriority: sorted.filter(n => n.priority >= 8).length,
      jobs: grouped.jobs?.length || 0,
      messages: grouped.messages?.length || 0,
      network: grouped.network?.length || 0,
      engagement: grouped.engagement?.length || 0
    }
  });
}
