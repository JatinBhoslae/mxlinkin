import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// DELETE /api/messaging/conversations/[conversationId]/participants/[participantId] - remove participant
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string; participantId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { conversationId, participantId } = await params;

    // Verify user is a participant in the conversation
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

    // Get the participant to remove
    const participantToRemove = await prisma.conversationParticipant.findUnique(
      {
        where: { id: participantId },
        include: {
          conversation: {
          }
        }
      },
    );

    if (!participantToRemove) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    if (participantToRemove.conversation.id !== conversationId) {
      return NextResponse.json(
        { error: "Participant not in this conversation" },
        { status: 400 }
      );
    }

    // Only allow removing yourself or if you're the one who added them (for simplicity, just allow self-removal)
    if (
      participantToRemove.userId !== session.user.id &&
      userParticipant.id !== participantId
    ) {
      return NextResponse.json(
        { error: "Can only remove yourself from conversation" },
        { status: 403 }
      );
    }

    // Remove participant
    await prisma.conversationParticipant.delete({
      where: { id: participantId }
    });

    // Update conversation's updatedAt
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing participant:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
