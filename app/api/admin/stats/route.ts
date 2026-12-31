import { isAdminSession } from '@/lib/admin-helpers'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/stats - get moderation statistics
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }
    if (!isAdminSession(session)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url);
    const days = parseInt(searchParams.get("days") || "30");
    const since = new Date();
    since.setDate(since.getDate() - days);

    // Reports statistics
    const totalReports = await prisma.report.count({
      where: { createdAt: { gte: since } }
    });

    const pendingReports = await prisma.report.count({
      where: {
        status: "PENDING",
        createdAt: { gte: since }
      }
    });

    const reviewingReports = await prisma.report.count({
      where: {
        status: "REVIEWING",
        createdAt: { gte: since }
      }
    });

    const resolvedReports = await prisma.report.count({
      where: {
        status: "RESOLVED",
        createdAt: { gte: since }
      }
    });

    const dismissedReports = await prisma.report.count({
      where: {
        status: "DISMISSED",
        createdAt: { gte: since }
      }
    });

    // Reports by reason
    const reportsByReason = await prisma.report.groupBy({
      by: ["reason"],
      where: { createdAt: { gte: since } },
      _count: { id: true }
    });

    // Reports by content type
    const reportsByContentType = await prisma.report.groupBy({
      by: ["contentType"],
      where: { createdAt: { gte: since } },
      _count: { id: true }
    });

    // Moderation actions
    const totalActions = await prisma.moderationLog.count({
      where: { createdAt: { gte: since } }
    });

    const actionsByType = await prisma.moderationLog.groupBy({
      by: ["action"],
      where: { createdAt: { gte: since } },
      _count: { id: true }
    });

    // User statistics
    const activeUsers = await prisma.user.count({
      where: { status: "ACTIVE" }
    });

    const suspendedUsers = await prisma.user.count({
      where: { status: "SUSPENDED" }
    });

    const bannedUsers = await prisma.user.count({
      where: { status: "BANNED" }
    });

    // Top reporters
    const topReporters = await prisma.report.groupBy({
      by: ["reporterId"],
      where: { createdAt: { gte: since } },
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10
    });

    const topReportersWithDetails = await Promise.all(
      topReporters.map(async (reporter) => {
        const user = await prisma.user.findUnique({
          where: { id: reporter.reporterId },
          select: {
            id: true,
            email: true
          }
        });
        return {
          user,
          reportCount: reporter._count.id
        };
      })
    );

    // Reports over time (daily)
    const reportsOverTime: Record<string, number> = {};
    const allReports = await prisma.report.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true }
    });

    allReports.forEach((report) => {
      const dateKey = report.createdAt.toISOString().split("T")[0];
      reportsOverTime[dateKey] = (reportsOverTime[dateKey] || 0) + 1;
    });

    // Platform totals for admin dashboard cards
    const [totalUsers, totalPosts, totalJobs] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.job.count()
    ]);

    return NextResponse.json({
      period: {
        days,
        since
      },
      reports: {
        total: totalReports,
        pending: pendingReports,
        reviewing: reviewingReports,
        resolved: resolvedReports,
        dismissed: dismissedReports,
        byReason: reportsByReason.map((r) => ({
          reason: r.reason,
          count: r._count.id
        })),
        byContentType: reportsByContentType.map((r) => ({
          contentType: r.contentType,
          count: r._count.id
        })),
        overTime: reportsOverTime
      },
      actions: {
        total: totalActions,
        byType: actionsByType.map((a) => ({
          action: a.action,
          count: a._count.id
        }))
      },
      users: {
        active: activeUsers,
        suspended: suspendedUsers,
        banned: bannedUsers
      },
      totalUsers,
      totalPosts,
      totalJobs,
      topReporters: topReportersWithDetails
    });
  } catch (error) {
    console.error("Error fetching moderation stats:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
    );
  }
}
