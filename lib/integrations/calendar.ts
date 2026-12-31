import { prisma } from '../db'

export type CalendarProvider = 'google' | 'outlook'

export interface CalendarEvent {
  title: string
  description?: string
  startTime: Date
  endTime: Date
  attendees?: string[]
  location?: string
}

export async function saveCalendarIntegration(
  userId: string,
  provider: CalendarProvider,
  accessToken: string,
  refreshToken: string,
  expiresAt: Date
) {
  await prisma.$executeRaw`
    INSERT INTO "CalendarIntegration" ("userId", "provider", "accessToken", "refreshToken", "expiresAt", "isActive")
    VALUES (${userId}::uuid, ${provider}, ${accessToken}, ${refreshToken}, ${expiresAt}, true)
    ON CONFLICT ("userId", "provider")
    DO UPDATE SET
      "accessToken" = EXCLUDED."accessToken",
      "refreshToken" = EXCLUDED."refreshToken",
      "expiresAt" = EXCLUDED."expiresAt",
      "isActive" = true,
      "updatedAt" = NOW()
  `
}

export async function getCalendarIntegration(userId: string, provider: CalendarProvider) {
  const results = await prisma.$queryRaw<any[]>`
    SELECT * FROM "CalendarIntegration"
    WHERE "userId" = ${userId}::uuid AND "provider" = ${provider} AND "isActive" = true
  `
  return results[0] || null
}

export async function createCalendarEvent(
  userId: string,
  provider: CalendarProvider,
  event: CalendarEvent
) {
  const integration = await getCalendarIntegration(userId, provider)
  if (!integration) {
    throw new Error('Calendar integration not found')
  }

  // Check if token is expired — refresh if needed
  if (new Date(integration.expiresAt) < new Date()) {
    const newToken = await refreshCalendarToken(userId, provider, integration.refreshToken)
    if (!newToken) {
      throw new Error('Access token expired and could not be refreshed')
    }
    integration.accessToken = newToken
  }

  if (provider === 'google') {
    return await createGoogleCalendarEvent(integration.accessToken, event)
  } else if (provider === 'outlook') {
    return await createOutlookCalendarEvent(integration.accessToken, event)
  }

  throw new Error('Unsupported calendar provider')
}

async function createGoogleCalendarEvent(accessToken: string, event: CalendarEvent) {
  const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: event.title,
      description: event.description,
      start: { dateTime: event.startTime.toISOString() },
      end: { dateTime: event.endTime.toISOString() },
      attendees: event.attendees?.map(email => ({ email })),
      location: event.location,
    }),
  })

  if (!response.ok) {
    throw new Error(`Google Calendar API error: ${response.statusText}`)
  }

  return await response.json()
}

async function createOutlookCalendarEvent(accessToken: string, event: CalendarEvent) {
  const response = await fetch('https://graph.microsoft.com/v1.0/me/events', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      subject: event.title,
      body: { contentType: 'HTML', content: event.description || '' },
      start: { dateTime: event.startTime.toISOString(), timeZone: 'UTC' },
      end: { dateTime: event.endTime.toISOString(), timeZone: 'UTC' },
      attendees: event.attendees?.map(email => ({
        emailAddress: { address: email },
        type: 'required',
      })),
      location: { displayName: event.location || '' },
    }),
  })

  if (!response.ok) {
    throw new Error(`Outlook Calendar API error: ${response.statusText}`)
  }

  return await response.json()
}

export async function disconnectCalendar(userId: string, provider: CalendarProvider) {
  await prisma.$executeRaw`
    UPDATE "CalendarIntegration"
    SET "isActive" = false
    WHERE "userId" = ${userId}::uuid AND "provider" = ${provider}
  `
}

async function refreshCalendarToken(
  userId: string,
  provider: CalendarProvider,
  refreshToken: string
): Promise<string | null> {
  try {
    let tokenUrl: string
    let body: Record<string, string>

    if (provider === 'google') {
      tokenUrl = 'https://oauth2.googleapis.com/token'
      body = {
        client_id: process.env.GOOGLE_CLIENT_ID ?? '',
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }
    } else {
      // Outlook / Microsoft
      const tenantId = process.env.MICROSOFT_TENANT_ID ?? 'common'
      tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
      body = {
        client_id: process.env.MICROSOFT_CLIENT_ID ?? '',
        client_secret: process.env.MICROSOFT_CLIENT_SECRET ?? '',
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
        scope: 'Calendars.ReadWrite offline_access',
      }
    }

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body).toString(),
    })

    if (!response.ok) {
      console.error(`Token refresh failed for ${provider}:`, response.statusText)
      return null
    }

    const data = await response.json()
    const newAccessToken: string = data.access_token
    const expiresIn: number = data.expires_in ?? 3600
    const expiresAt = new Date(Date.now() + expiresIn * 1000)

    await saveCalendarIntegration(userId, provider, newAccessToken, refreshToken, expiresAt)

    return newAccessToken
  } catch (error) {
    console.error('Failed to refresh calendar token:', error)
    return null
  }
}
