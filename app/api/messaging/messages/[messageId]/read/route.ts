import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// PATCH /api/messaging/messages/[messageId]/read - mark message as read
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ messageId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { messageId } = await params;

    // Get the message to verify user is a participant in the conversation
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        conversation: {
          select: {
            participants: {
              where: { userId: session.user.id }
            }
          }
        }
      }
    });

    if (!message) {
      return NextResponse.json(
        { error: "Message not found" },
        { status: 404 }
      );
    }

    if (!message.conversation.participants.length) {
      return NextResponse.json(
        { error: "Not authorized to read this message" },
        { status: 403 }
      );
    }

    // Create read status record
    const readStatus = await prisma.messageReadStatus.upsert({
      where: {
        messageId_userId: {
          messageId,
          userId: session.user.id
        }
      },
      create: {
        messageId,
        userId: session.user.id
      },
      update: {
        readAt: new Date()
      },

      include: {
        user: { select: { id: true, name: true, image: true } }
      }
    });

    return NextResponse.json(readStatus);
  } catch (error) {
    console.error("Error marking message as read:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
