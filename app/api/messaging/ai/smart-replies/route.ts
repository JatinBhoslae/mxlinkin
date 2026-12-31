// AI Smart Reply Suggestions
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { messageId } = await req.json();

  if (!messageId) {
    return NextResponse.json(
        { error: 'Message ID required' },
        { status: 400 });
  }

  // Get the message to generate replies for
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: {
      content: true,
      conversationId: true
    }
  });

  if (!message) {
    return NextResponse.json(
        { error: 'Message not found' },
        { status: 404 });
  }

  // Verify user is part of the conversation
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: message.conversationId,
      participants: {
        some: { userId: session.user.id }
      }
    }
  });

  if (!conversation) {
    return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 });
  }

  // In a real implementation, this would use AI (OpenAI, etc.) to generate context-aware replies
  // For now, we'll return predefined smart replies based on message analysis
  const smartReplies = generateSmartReplies(message.content);

  return NextResponse.json({ suggestions: smartReplies });
}

function generateSmartReplies(messageContent: string): string[] {
  const content = messageContent.toLowerCase();

  // Question detection
  if (content.includes('?') || content.includes('how') || content.includes('what') || content.includes('when') || content.includes('where')) {
    return [
      "I'll look into that and get back to you shortly.",
      "Great question! Let me check and respond.",
      "That's a good point. I'll need to think about it.",
    ];
  }

  // Meeting/call requests
  if (content.includes('meet') || content.includes('call') || content.includes('schedule') || content.includes('available')) {
    return [
      "Sure, I'm available this week. When works for you?",
      "Let me check my calendar and get back to you.",
      "That sounds great! How about Tuesday or Wednesday?",
    ];
  }

  // Thanks/appreciation
  if (content.includes('thank') || content.includes('appreciate') || content.includes('great')) {
    return [
      "You're very welcome!",
      "Happy to help!",
      "Glad I could assist!",
    ];
  }

  // Introductions
  if (content.includes('nice to meet') || content.includes('introduction') || content.includes('connect')) {
    return [
      "Nice to meet you too! Looking forward to staying in touch.",
      "Great to connect with you!",
      "Thanks for reaching out! Happy to connect.",
    ];
  }

  // Job/opportunity related
  if (content.includes('job') || content.includes('opportunity') || content.includes('position') || content.includes('role')) {
    return [
      "I'd love to learn more about this opportunity.",
      "This sounds interesting. Could you share more details?",
      "Thank you for thinking of me. I'm interested!",
    ];
  }

  // Default replies
  return [
    "Thanks for your message!",
    "Got it, thanks!",
    "I appreciate you reaching out.",
  ];
}
