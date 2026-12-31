// AI Reply Suggestions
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

  const { messageContent, conversationId } = await req.json();

  if (!messageContent) {
    return NextResponse.json(
        { error: 'Message content required' },
        { status: 400 });
  }

  // Verify user is participant
  if (conversationId) {
    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId: session.user.id
      }
    });

    if (!participant) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 });
    }
  }

  // Generate simple rule-based suggestions
  const suggestions = generateSuggestions(messageContent);

  return NextResponse.json({ suggestions });
}

function generateSuggestions(message: string): string[] {
  const lowercaseMessage = message.toLowerCase();

  // Question patterns
  if (lowercaseMessage.includes('?')) {
    if (lowercaseMessage.includes('how are you')) {
      return [
        "I'm doing well, thanks! How about you?",
        "Great, thanks for asking! How are things with you?",
        "I'm good! How's your day going?",
      ];
    }
    if (lowercaseMessage.includes('meeting')) {
      return [
        'Yes, that time works for me!',
        'Let me check my calendar and get back to you.',
        'Would it be possible to reschedule?',
      ];
    }
    if (lowercaseMessage.includes('available') || lowercaseMessage.includes('free')) {
      return [
        'Yes, I am available!',
        'Let me check my schedule.',
        'When works best for you?',
      ];
    }
    return [
      'Yes, absolutely!',
      'Let me think about that.',
      'Can you provide more details?',
    ];
  }

  // Thank you patterns
  if (lowercaseMessage.includes('thank') || lowercaseMessage.includes('thanks')) {
    return [
      "You're welcome!",
      'Happy to help!',
      'Anytime!',
    ];
  }

  // Greeting patterns
  if (
    lowercaseMessage.includes('hi ') ||
    lowercaseMessage.includes('hello') ||
    lowercaseMessage.includes('hey')
  ) {
    return [
      'Hi! How can I help you?',
      'Hello! Good to hear from you!',
      'Hey! What\'s up?',
    ];
  }

  // Congratulations patterns
  if (lowercaseMessage.includes('congrat')) {
    return [
      'Thank you so much!',
      'I really appreciate it!',
      'Thanks! It means a lot!',
    ];
  }

  // Default suggestions
  return [
    'Thanks for reaching out!',
    'Got it, thanks!',
    "I'll get back to you on this.",
  ];
}
