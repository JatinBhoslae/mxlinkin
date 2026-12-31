import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [signalsLeads, notifications, recommendationCandidates] = await Promise.all([
      prisma.lead.findMany({
        where: {
          savedById: session.user.id,
        },
        take: 10,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.notification.findMany({
        where: { userId: session.user.id, read: false },
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: {
          profile: { isNot: null },
          NOT: {
            savedLeads: {
              some: { savedById: session.user.id },
            },
          },
        },
        take: 10,
        orderBy: { updatedAt: 'desc' },
        include: {
          profile: {
            select: {
              headline: true,
            },
          },
        },
      }),
    ])

    const signalAlerts = signalsLeads
      .filter((lead) => !!lead.buyingSignals)
      .flatMap((lead) => {
      const rawSignals = Array.isArray(lead.buyingSignals)
        ? lead.buyingSignals
        : typeof lead.buyingSignals === 'object' && lead.buyingSignals
          ? Object.values(lead.buyingSignals as Record<string, unknown>)
          : []

        return rawSignals.slice(0, 2).map((signal: any, index: number) => ({
        id: `signal-${lead.id}-${index}`,
        source: 'signals',
        severity: signal?.strength === 'strong' ? 'high' : 'medium',
        title: 'Buying signal detected',
        message: signal?.description || 'Activity indicates buying intent',
        leadId: lead.userId,
        company: lead.company,
        createdAt: lead.updatedAt,
        link: `/sales/leads/${lead.userId}`,
        }))
      })

    const recommendationAlerts = recommendationCandidates.slice(0, 5).map((candidate) => ({
      id: `rec-${candidate.id}`,
      source: 'recommendations',
      severity: 'medium',
      title: 'New recommended lead',
      message: candidate.profile?.headline || 'Lead matches your search patterns',
      leadId: candidate.id,
      createdAt: candidate.updatedAt,
      link: `/profile/${candidate.id}`,
    }))

    const notificationAlerts = notifications.slice(0, 5).map((notification) => ({
      id: `notif-${notification.id}`,
      source: 'notifications',
      severity: 'low',
      title: String(notification.type || 'Notification'),
      message: (notification.data as { message?: string } | null)?.message || 'You have a new update',
      createdAt: notification.createdAt,
    }))

    const alerts = [...signalAlerts, ...recommendationAlerts, ...notificationAlerts]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 20)

    return NextResponse.json({
      alerts,
      meta: {
        signalsUsed: signalAlerts.length > 0,
        recommendationsUsed: recommendationAlerts.length > 0,
        notificationsFallbackUsed: notificationAlerts.length > 0,
      },
    })
  } catch (error) {
    console.error('Error fetching sales alerts:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
