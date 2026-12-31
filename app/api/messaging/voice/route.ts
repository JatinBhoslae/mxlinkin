import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/api-auth";

/**
 * POST /api/messaging/voice
 * Upload and send a voice message
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const bodySchema = z.object({
    conversationId: z.string(),
    audioUrl: z.string().url(), // Pre-uploaded audio file URL
    duration: z.number().min(1).max(300), // 1 second to 5 minutes
    waveform: z.array(z.number()).optional(), // Audio waveform data for visualization
    transcription: z.string().optional(), // Optional AI transcription
  });

  const body = await req.json();
  const validation = bodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues  },
        { status: 400 }
      );
  }

  const { conversationId, audioUrl, duration, waveform, transcription } = validation.data;

  // Verify user is participant in conversation
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId: session.user.id
      }
    }
  });

  if (!participant) {
    return NextResponse.json(
        { error: "Not a participant in this conversation" },
        { status: 403 }
      );
  }

  // Create message with voice attachment
  const message = await prisma.message.create({
    data: {
      conversationId,
      authorId: session.user.id,
      senderId: session.user.id,
      content: transcription || "[Voice Message]"
    },
    include: {
      sender: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      attachments: true
    }
  });

  await prisma.messageAttachment.create({
    data: {
      messageId: message.id,
      fileName: `voice-${Math.round(duration)}s`,
      fileUrl: audioUrl,
      fileType: "audio"
    }
  });

  // Update conversation lastMessageAt
  return NextResponse.json({
    message: {
      ...message,
      attachments: [
        ...(message.attachments || []),
        {
          messageId: message.id,
          fileName: `voice-${Math.round(duration)}s`,
          fileUrl: audioUrl,
          fileType: "audio"
        }
      ],
      voice: {
        audioUrl,
        duration,
        waveform,
        transcription: transcription || null
      }
    }
  });
}

/**
 * GET /api/messaging/voice/[messageId]
 * Get voice message details
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const messageId = searchParams.get("messageId");

  if (!messageId) {
    return NextResponse.json(
        { error: "Message ID required" },
        { status: 400 });
  }

  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      sender: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      conversation: {
        include: {
          participants: {
            where: { userId: session.user.id }
          }
        }
      },
      attachments: true
    }
  });

  if (!message) {
    return NextResponse.json(
      { error: "Message not found" },
      { status: 404 }
    );
  }

  // Verify user is participant
  if (message.conversation.participants.length === 0) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  const audioAttachment = message.attachments.find((att) => att.fileType?.startsWith("audio") || att.fileName.toLowerCase().includes("voice"));
  if (!audioAttachment) {
    return NextResponse.json(
        { error: "Not a voice message" },
        { status: 400 });
  }

  return NextResponse.json({
    message: {
      ...message,
      voice: {
        audioUrl: audioAttachment.fileUrl,
        duration: audioAttachment.fileName.startsWith("voice-") ? Number(audioAttachment.fileName.replace("voice-", "").replace("s", "")) : null
      }
    }
  });
}

/**
 * POST /api/messaging/voice/transcribe
 * Request transcription for a voice message
 */
export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const bodySchema = z.object({
    messageId: z.string()
  });

  const body = await req.json();
  const validation = bodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues },
        { status: 400 }
      );
  }

  const { messageId } = validation.data;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      conversation: {
        select: {
          participants: {
            where: { userId: session.user.id }
          }
        }
      },
      attachments: true
    }
  });

  if (!message) {
    return NextResponse.json(
        { error: "Message not found" },
        { status: 404 });
  }

  if (message.conversation.participants.length === 0) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  // In a real implementation, this would call a speech-to-text API
  // For now, we'll simulate it
  const audioAttachment = message.attachments.find((att) => att.fileType?.startsWith("audio") || att.fileName.toLowerCase().includes("voice"));
  if (!audioAttachment) {
    return NextResponse.json(
        { error: "Not a voice message" },
        { status: 400 });
  }

  const simulatedTranscription = "This is a simulated transcription. In production, use services like Google Speech-to-Text, AWS Transcribe, or Azure Speech.";
  const updated = await prisma.message.update({
    where: { id: messageId },
    data: {
      content: simulatedTranscription
    },
    include: {
      attachments: true
    }
  });

  return NextResponse.json({
    message: {
      ...updated,
      voice: {
        audioUrl: audioAttachment.fileUrl,
        transcription: simulatedTranscription
      }
    }
  });
}
