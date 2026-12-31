export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { AlertType, AlertSeverity } from '@prisma/client'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/trending/alerts
 * List the current user's trending alerts
 */
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const alerts = await prisma.trendingAlert.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ alerts })
}

/**
 * POST /api/trending/alerts
 * Create a new trending alert for the current user
 * Body: { topic: string, alertThreshold?: number, alertFrequency?: string }
 */
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await req.json()) as {
    topic?: string
    alertThreshold?: number
    alertFrequency?: string
  }

  const { topic, alertThreshold, alertFrequency } = body

  if (!topic || typeof topic !== 'string') {
    return NextResponse.json({ error: 'topic is required' }, { status: 400 })
  }

  const alert = await prisma.trendingAlert.create({
    data: {
      userId: session.user.id,
      type: AlertType.VIRAL_TREND,
      severity: AlertSeverity.MEDIUM,
      title: `Alert: ${topic}`,
      message: `You will be notified when "${topic}" starts trending`,
      topic,
      metadata: {
        alertThreshold: alertThreshold ?? null,
        alertFrequency: alertFrequency ?? null,
      },
    },
  })

  return NextResponse.json({ alert }, { status: 201 })
}
