// Google Calendar Integration
export const runtime = 'nodejs';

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

  const { eventId, title, description, startTime, endTime, attendeeEmails } = await req.json();

  if (!eventId || !title || !startTime) {
    return NextResponse.json(
        { error: 'Event ID, title, and start time required' },
        { status: 400 });
  }

  // Get user's Google OAuth token
  const oauthConnection = await prisma.oAuthConnection.findFirst({
    where: {
      userId: session.user.id,
      provider: 'google'
    }
  });

  if (!oauthConnection) {
    return NextResponse.json(
        { error: 'Google Calendar not connected' },
        { status: 400 });
  }

  // Create calendar event via Google Calendar API
  try {
    const calendarEvent = {
      summary: title,
      description,
      start: {
        dateTime: new Date(startTime).toISOString(),
        timeZone: 'UTC'
      },
      end: {
        dateTime: endTime ? new Date(endTime).toISOString() : new Date(new Date(startTime).getTime() + 3600000).toISOString(),
        timeZone: 'UTC'
      },
      attendees: attendeeEmails?.map((email: string) => ({ email })),
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 },
          { method: 'popup', minutes: 30 }
        ]
      }
    };

    const response = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${oauthConnection.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(calendarEvent)
      }
    );

    if (response.status === 401) {
      return NextResponse.json(
        { error: 'Google authorization expired. Please reconnect your Google account.' },
        { status: 401 }
      );
    }

    if (!response.ok) {
      const errBody = await response.json() as { error?: { message?: string } };
      throw new Error(errBody?.error?.message ?? `Google API error ${response.status}`);
    }

    const result = await response.json() as { id: string; htmlLink: string };

    await prisma.calendarSync.create({
      data: {
        userId: session.user.id,
        provider: 'google',
        eventId,
        externalEventId: result.id,
        syncedAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      calendarEventId: result.id,
      htmlLink: result.htmlLink
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Google Calendar sync error:', message);
    return NextResponse.json(
        { error: message },
        { status: 500 });
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const syncs = await prisma.calendarSync.findMany({
    where: { userId: session.user.id, provider: 'google' },
    orderBy: { syncedAt: 'desc' },
    take: 50
  });

  return NextResponse.json(syncs);
}
