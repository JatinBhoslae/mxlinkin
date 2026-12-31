import { auth } from '@/lib/api-auth';
import { requireAdmin } from '@/lib/admin-rbac';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const denial = await requireAdmin(session.user.id);
    if (denial) {
      return NextResponse.json({ error: denial.error }, { status: denial.status });
    }

    const now = new Date();
    const oneDayAgo = new Date(now);
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      totalUsers,
      activeUsersToday,
      newUsersThisWeek,
      totalPosts,
      postsToday,
      pendingReports,
      resolvedReportsThisWeek,
      bannedUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { updatedAt: { gte: oneDayAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.post.count(),
      prisma.post.count({ where: { createdAt: { gte: oneDayAgo } } }),
      prisma.report.count({ where: { status: 'PENDING' } }),
      prisma.report.count({ where: { status: 'RESOLVED', updatedAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { status: 'BANNED' } }),
    ]);

    const dailyActivityRows = await prisma.post.groupBy({
      by: ['createdAt'],
      where: { createdAt: { gte: sevenDaysAgo } },
      _count: { id: true },
      orderBy: { createdAt: 'asc' },
    });

    const dailyActivity = dailyActivityRows.map((row) => ({
      date: row.createdAt.toISOString().split('T')[0],
      value: row._count.id,
    }));

    return NextResponse.json({
      totalUsers,
      activeUsersToday,
      newUsersThisWeek,
      totalPosts,
      postsToday,
      pendingReports,
      resolvedReportsThisWeek,
      bannedUsers,
      dailyActivity,
    });
  } catch (error) {
    console.error('Error fetching admin analytics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
