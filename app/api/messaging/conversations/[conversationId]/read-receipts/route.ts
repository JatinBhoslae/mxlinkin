import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/messaging/conversations/[conversationId]/read-receipts - get read status for all messages in conversation
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { conversationId } = await params;

    // Verify user is a participant
    const userParticipant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId: session.user.id
      }
    });

    if (!userParticipant) {
      return NextResponse.json(
        { error: "Not a participant in this conversation" },
        { status: 403 }
      );
    }

    // Get all read statuses for this conversation's messages
    const readReceipts = await prisma.messageReadStatus.findMany({
      where: {
        message: {
          conversationId
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      },
      orderBy: { readAt: "desc" }
    });

    // Group by message
    type ReadUser = { id: string; name: string | null; image: string | null }

    const groupedByMessage = readReceipts.reduce(
      (acc, receipt) => {
        if (!acc[receipt.messageId]) {
          acc[receipt.messageId] = [];
        }
        acc[receipt.messageId].push({
          user: receipt.user as ReadUser,
          readAt: receipt.readAt
        });
        return acc;
      },
      {} as Record<string, Array<{ user: ReadUser; readAt: Date }>>
    );

    return NextResponse.json(groupedByMessage);
  } catch (error) {
    console.error("Error fetching read receipts:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PATCH /api/messaging/conversations/[conversationId]/read-receipts
// Mark all unread messages in this conversation as read for the current user
export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId } = await params;
    const userId = session.user.id;

    // Verify participation
    const participant = await prisma.conversationParticipant.findFirst({
      where: { conversationId, userId },
    });
    if (!participant) {
      return NextResponse.json({ error: "Not a participant" }, { status: 403 });
    }

    // Find all messages in this conversation not yet read by this user
    const unreadMessages = await prisma.message.findMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readStatuses: { none: { userId } },
      },
      select: { id: true },
    });

    if (unreadMessages.length > 0) {
      await prisma.messageReadStatus.createMany({
        data: unreadMessages.map((m) => ({
          messageId: m.id,
          userId,
          readAt: new Date(),
        })),
        skipDuplicates: true,
      });
    }

    return NextResponse.json({ markedRead: unreadMessages.length });
  } catch (error) {
    console.error("Error marking conversation as read:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
