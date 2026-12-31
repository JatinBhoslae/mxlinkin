// Video Call Room Management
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

  const { participantIds, title, scheduledFor, duration } = await req.json();

  if (!participantIds || !Array.isArray(participantIds)) {
    return NextResponse.json(
        { error: 'Participant IDs required' },
        { status: 400 });
  }

  // Generate unique room ID
  const roomId = crypto.randomUUID();

  const videoCall = await prisma.videoCall.create({
    data: {
      id: roomId,
      hostId: session.user.id,
      title: title || 'Video Call',
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
      duration: duration || 30,
      status: scheduledFor ? 'SCHEDULED' : 'ACTIVE',
      participants: {
        create: [
          {
            userId: session.user.id,
            role: 'HOST'
          },
          ...participantIds.map((pid: string) => ({
            userId: pid,
            role: 'PARTICIPANT'
          }))
        ]
      }
    },
    include: {
      participants: {
        include: {
          user: {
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
          }
        }
      }
    }
  });

  // Send notifications to participants
  for (const participantId of participantIds) {
    await prisma.notification.create({
      data: {
        id: crypto.randomUUID(),
        userId: participantId,
        type: 'NEW_MESSAGE',
        data: {
          message: `${session.user.name} invited you to a video call${title ? `: ${title}` : ''}`,
          callId: roomId,
          callUrl: `/video-call/${roomId}`
        }
      }
    });
  }

  return NextResponse.json({
    ...videoCall,
    joinUrl: `/video-call/${roomId}`,
    // In production, you would generate actual WebRTC credentials here
    rtcConfig: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
        // Add TURN servers in production
      ]
    }
  });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  const calls = await prisma.videoCall.findMany({
    where: {
      AND: [
        {
          participants: {
            some: { userId: session.user.id }
          }
        },
        status ? { status: status as any } : {}
      ]
    },
    include: {
      host: {
        select: {
          id: true,
          name: true,
          profile: {
            select: { photoUrl: true }
          }
        }
      },
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              profile: {
                select: { photoUrl: true }
              }
            }
          }
        }
      }
    },
    orderBy: { scheduledFor: 'desc' },
    take: 50
  });

  return NextResponse.json(calls);
}
