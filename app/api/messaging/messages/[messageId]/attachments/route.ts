import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/messaging/messages/[messageId]/attachments - add attachment to message
export async function POST(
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
    const body = await req.json();
    const { fileName, fileUrl, fileSize, fileType } = body;

    if (!fileName || !fileUrl) {
      return NextResponse.json(
        { error: "fileName and fileUrl are required" },
        { status: 400 }
      );
    }

    // Get the message to verify user is the author
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        conversation: {
          include: {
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
        { status: 404 });
    }

    if (message.authorId !== session.user.id) {
      return NextResponse.json(
        { error: "Only message author can add attachments" },
        { status: 403 }
      );
    }

    // Create attachment
    const attachment = await prisma.messageAttachment.create({
      data: {
        messageId,
        fileName,
        fileUrl,
        fileSize,
        fileType
      }
    });

    return NextResponse.json(attachment, { status: 201 });
  } catch (error) {
    console.error("Error adding attachment:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/messaging/messages/[messageId]/attachments - list message attachments
export async function GET(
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
          include: {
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
        { status: 404 });
    }

    if (!message.conversation.participants.length) {
      return NextResponse.json(
        { error: "Not authorized to view this message" },
        { status: 403 }
      );
    }

    // Get attachments
    const attachments = await prisma.messageAttachment.findMany({
      where: { messageId },

      orderBy: { uploadedAt: "asc" }
    });

    return NextResponse.json(attachments);
  } catch (error) {
    console.error("Error fetching attachments:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
