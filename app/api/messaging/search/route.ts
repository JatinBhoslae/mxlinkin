// Message Search
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q');
  const conversationId = searchParams.get('conversationId');
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);

  if (!query) {
    return NextResponse.json(
        { error: 'Search query required' },
        { status: 400 });
  }

  // Get user's conversations
  const userConversations = await prisma.conversationParticipant.findMany({
    where: { userId: session.user.id },
    select: { conversationId: true }
  });

  const conversationIds = userConversations.map((p: typeof userConversations[0]) => p.conversationId);

  const whereClause: any = {
    conversationId: { in: conversationIds },
    content: { contains: query, mode: 'insensitive' }
  };

  if (conversationId) {
    whereClause.conversationId = conversationId;
  }

  const messages = await prisma.message.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      author: {
        select: {
          id: true,
          name: true,
          profile: {
            select: {
              photoUrl: true,
              headline: true
            }
          }
        }
      },
      conversation: {
        select: {
          id: true,
          participants: {
            select: {
              user: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        }
      }
    }
  });

  return NextResponse.json({
    messages,
    query,
    count: messages.length
  });
}
