// Join/Leave Video Call
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ callId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { callId } = await params;
  const { action } = await req.json(); // join, leave, end

  const call = await prisma.videoCall.findUnique({
    where: { id: callId },

    include: {
      participants: true
    }
  });

  if (!call) {
    return NextResponse.json(
        { error: 'Call not found' },
        { status: 404 });
  }

  if (action === 'join') {
    // Update participant status
    await prisma.videoCallParticipant.updateMany({
      where: {
        callId,
        userId: session.user.id
      },

      data: {
        joinedAt: new Date()
      }
    });

    // Update call status to ACTIVE if it was scheduled
    if (call.status === 'SCHEDULED') {
      await prisma.videoCall.update({
        where: { id: callId },
        data: {
          status: 'ACTIVE'
        }
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Joined call',
      rtcConfig: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' }
        ]
      }
    });
  }

  if (action === 'leave') {
    // Update participant left time
    await prisma.videoCallParticipant.updateMany({
      where: {
        callId,
        userId: session.user.id
      },
      data: {
        leftAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Left call'
    });
  }

  if (action === 'end') {
    // Only host can end the call
    if (call.hostId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.videoCall.update({
      where: { id: callId },
      data: {
        status: 'COMPLETED'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Call ended'
    });
  }

  return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 });
}
