import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { leadId, signals } = await req.json()

    // Create intent signal record
    await prisma.$executeRaw`
      INSERT INTO "IntentSignal" ("leadId", "userId", "signals", "createdAt")
      VALUES (${leadId}::uuid, ${session.user.id}::uuid, ${JSON.stringify(signals)}::jsonb, NOW())
    `

    // Calculate intent score based on signals
    const score = calculateIntentScore(signals)

    // Update lead score
    await prisma.lead.update({
      where: { id: leadId },
      data: { score }
    })

    return NextResponse.json({ success: true, score })
  } catch (error) {
    console.error('Intent signal error:', error)
    return NextResponse.json(
        { error: 'Failed to record signal' },
        { status: 500 })
  }
}

function calculateIntentScore(signals: any[]): number {
  let score = 0
  
  for (const signal of signals) {
    switch (signal.type) {
      case 'profile_view':
        score += 5
        break
      case 'content_engagement':
        score += 10
        break
      case 'job_posting':
        score += 15
        break
      case 'hiring_spree':
        score += 20
        break
      case 'funding_announcement':
        score += 25
        break
      default:
        score += 1
    }
  }

  return Math.min(100, score)
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    // Get high-intent leads
    const leads = await prisma.lead.findMany({
      where: {
        userId: session.user.id,
        score: { gte: 70 }
      },
      orderBy: { score: 'desc' },
      take: 50
    });

    return NextResponse.json(leads)
  } catch (error) {
    console.error('Intent leads fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch leads' },
        { status: 500 })
  }
}
