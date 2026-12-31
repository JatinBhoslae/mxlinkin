import { isAdminSession } from '@/lib/admin-helpers'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/users/[userId]/moderation-log - view user's moderation history
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }
    if (!isAdminSession(session)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { userId } = await params;

    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        image: true,
        status: true,
        suspendedUntil: true,
        suspensionReason: true,
        createdAt: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 });
    }

    // Get moderation logs
    const moderationLogs = await prisma.moderationLog.findMany({
      where: { targetUserId: userId },
      include: {
        moderator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        report: {
          select: {
            id: true,
            contentType: true,
            reason: true,
            description: true,
            status: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    // Get reports submitted by this user
    const reportsSubmitted = await prisma.report.count({
      where: { reporterId: userId }
    });

    // Get reports about this user
    const reportsReceived = await prisma.report.count({
      where: { reportedUserId: userId }
    });

    return NextResponse.json({
      user,
      moderationLogs,
      stats: {
        totalActions: moderationLogs.length,
        reportsSubmitted,
        reportsReceived,
        warnings: moderationLogs.filter((log) => log.action === "WARN").length,
        suspensions: moderationLogs.filter((log) => log.action === "SUSPEND_USER")
          .length,
        bans: moderationLogs.filter((log) => log.action === "BAN_USER").length,
        contentRemovals: moderationLogs.filter(
          (log) => log.action === "REMOVE_CONTENT"
        ).length
      }
    });
  } catch (error) {
    console.error("Error fetching moderation log:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
