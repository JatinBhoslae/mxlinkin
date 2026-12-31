import { isAdminSession } from '@/lib/admin-helpers'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// PATCH /api/admin/users/[userId]/status - update user status
export async function PATCH(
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
    const body = await req.json();
    const { status, suspendedUntil, suspensionReason, reason, notes } = body;

    if (!status) {
      return NextResponse.json(
        { error: "status is required" },
        { status: 400 });
    }

    // Validate status
    const validStatuses = ["ACTIVE", "SUSPENDED", "BANNED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 });
    }

    // Get current user
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        status: true
      }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 });
    }

    // Prevent self-moderation
    if (userId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot modify your own status" },
        { status: 400 }
      );
    }

    // Update user status
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        status,
        suspendedUntil:
          status === "SUSPENDED" && suspendedUntil
            ? new Date(suspendedUntil)
            : null,
        suspensionReason:
          status === "ACTIVE"
            ? null
            : suspensionReason || reason || "Violation of community guidelines"
      },
      select: {
        id: true,
        email: true,
        status: true,
        suspendedUntil: true,
        suspensionReason: true
      }
    });

    // Create moderation log
    const action =
      status === "SUSPENDED"
        ? "SUSPEND_USER"
        : status === "BANNED"
        ? "BAN_USER"
        : "DISMISS"; // Reactivating

    await prisma.moderationLog.create({
      data: {
        moderatorId: session.user.id,
        targetUserId: userId,
        action,
        reason: reason || `User status changed to ${status}`,
        notes: notes || null
      }
    });

    // Create notification for user (if not banned)
    if (status !== "BANNED") {
      await prisma.notification.create({
        data: {
          userId,
          type: "NEW_MESSAGE", // Using existing type,
          data: {
            message:
              status === "SUSPENDED"
                ? "Your account has been suspended"
                : status === "ACTIVE"
                ? "Your account has been reactivated"
                : "Your account status has been updated",
            reason: suspensionReason || reason,
            suspendedUntil: suspendedUntil || null
          }
        }
      });
    }

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("Error updating user status:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/admin/users/[userId]/status - get user status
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

    return NextResponse.json(user);
  } catch (error) {
    console.error("Error fetching user status:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
