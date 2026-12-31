import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-helpers";
import { NextRequest, NextResponse } from "next/server";

// POST /api/admin/moderate - take moderation action
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    // Check admin access using proper authorization
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json(
        { error: authError.error },
        { status: authError.status }
      );
    }

    // TypeScript knows session is non-null after authorizeAdmin check
    const userId = session!.user!.id!;
    const userEmail = session!.user!.email!;

    const body = await req.json();
    const {
      reportId,
      action,
      targetUserId,
      contentType,
      contentId,
      reason,
      notes,
      suspendUntil
    } = body;

    if (!action) {
      return NextResponse.json(
        { error: "action is required" },
        { status: 400 }
      );
    }

    // Validate action
    const validActions = [
      "WARN",
      "REMOVE_CONTENT",
      "SUSPEND_USER",
      "BAN_USER",
      "DISMISS",
    ];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
    }

    // Create moderation log
    const moderationLog = await prisma.moderationLog.create({
      data: {
        reportId: reportId || null,
        moderatorId: userId,
        targetUserId: targetUserId || null,
        contentType: contentType || null,
        contentId: contentId || null,
        action,
        reason,
        notes
      },
      include: {
        moderator: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        targetUser: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true
          }
        },
        report: {
          select: {
            id: true,
            contentType: true,
            reason: true,
            status: true
          }
        }
      }
    });

    // Execute action
    switch (action) {
      case "SUSPEND_USER":
        if (targetUserId) {
          await prisma.user.update({
            where: { id: targetUserId },
            data: {
              status: "SUSPENDED",
              suspensionReason: reason || "Violated community guidelines"
            }
          });
        }
        break;

      case "BAN_USER":
        if (targetUserId) {
          await prisma.user.update({
            where: { id: targetUserId },
            data: {
              status: "BANNED"
            }
          });
        }
        break;

      case "REMOVE_CONTENT":
        // Delete the content based on contentType
        if (contentType && contentId) {
          try {
            switch (contentType) {
              case "post":
                await prisma.post.delete({ where: { id: contentId } });
                break;
              case "comment":
                await prisma.comment.delete({ where: { id: contentId } });
                break;
              case "message":
                await prisma.message.delete({ where: { id: contentId } });
                break;
              case "job":
                await prisma.job.delete({ where: { id: contentId } });
                break;
              default:
                break;
            }
          } catch (deleteError) {
            console.error("Error deleting content:", deleteError);
            // Content may already be deleted, continue
          }
        }
        break;

      case "WARN":
        // Create notification for user warning
        if (targetUserId) {
          await prisma.notification.create({
            data: {
              userId: targetUserId,
              type: "NEW_MESSAGE",
              data: {
                message: reason || "You have received a warning from moderators",
                moderatorId: userId
              }
            }
          });
        }
        break;

      case "DISMISS":
        // No action needed, just log it
        break;
    }

    // If reportId is provided, update report status
    if (reportId) {
      await prisma.report.update({
        where: { id: reportId },
        data: {
          status: action === "DISMISS" ? "DISMISSED" : "RESOLVED",
          resolvedAt: new Date()
        }
      });
    }

    return NextResponse.json(moderationLog, { status: 201 });
  } catch (error) {
    console.error("Error taking moderation action:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
    );
  }
}
