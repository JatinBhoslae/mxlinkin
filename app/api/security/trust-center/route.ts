import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { logSecurityEvent } from '@/lib/security-middleware'

type RiskSeverity = 'low' | 'medium' | 'high'

function parseDeviceInfo(deviceInfo: unknown) {
  if (!deviceInfo || typeof deviceInfo !== 'object') {
    return {
      deviceName: 'Unknown Device',
      platform: 'Unknown Platform',
      browser: 'Unknown Browser'
    }
  }

  const data = deviceInfo as Record<string, unknown>
  return {
    deviceName: typeof data.deviceName === 'string' ? data.deviceName : 'Unknown Device',
    platform: typeof data.platform === 'string' ? data.platform : 'Unknown Platform',
    browser: typeof data.browser === 'string' ? data.browser : 'Unknown Browser'
  }
}

function buildRiskAlerts(input: {
  twoFactorEnabled: boolean
  emailVerified: Date | null
  phoneVerified: boolean
  activeSessions: number
  trustedDevices: number
}): Array<{ id: string; severity: RiskSeverity; title: string; description: string; action: string }> {
  const alerts: Array<{ id: string; severity: RiskSeverity; title: string; description: string; action: string }> = []

  if (!input.twoFactorEnabled) {
    alerts.push({
      id: '2fa-disabled',
      severity: 'high',
      title: 'Two-factor authentication is disabled',
      description: 'Your account is more vulnerable without a second verification factor.',
      action: '/settings/security/2fa'
    })
  }

  if (!input.emailVerified) {
    alerts.push({
      id: 'email-unverified',
      severity: 'medium',
      title: 'Email is not verified',
      description: 'Verify your primary email to improve account recovery safety.',
      action: '/settings/account'
    })
  }

  if (!input.phoneVerified) {
    alerts.push({
      id: 'phone-unverified',
      severity: 'medium',
      title: 'Phone is not verified',
      description: 'Phone verification improves account recovery and step-up challenges.',
      action: '/settings/security/2fa'
    })
  }

  if (input.activeSessions > 4) {
    alerts.push({
      id: 'many-sessions',
      severity: 'low',
      title: 'Multiple active sessions detected',
      description: 'Review and revoke old sessions if they look unfamiliar.',
      action: '/settings/security'
    })
  }

  if (input.trustedDevices === 0) {
    alerts.push({
      id: 'no-trusted-devices',
      severity: 'low',
      title: 'No trusted devices registered',
      description: 'Trusted devices help identify unusual sign-ins over time.',
      action: '/settings/security'
    })
  }

  return alerts
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        twoFactorEnabled: true,
        phoneVerified: true,
        sessions: {
          select: {
            id: true,
            expires: true
          },
          orderBy: { expires: 'desc' }
        },
        pushSubscriptions: {
          select: {
            id: true,
            endpoint: true,
            deviceInfo: true,
            createdAt: true,
            updatedAt: true
          },
          orderBy: { updatedAt: 'desc' }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const activeSessions = user.sessions.map((item, index) => ({
      id: item.id,
      expiresAt: item.expires,
      isCurrent: index === 0,
      source: 'web'
    }))

    const trustedDevices = user.pushSubscriptions.map((item) => {
      const parsed = parseDeviceInfo(item.deviceInfo)
      return {
        id: item.id,
        endpoint: item.endpoint,
        createdAt: item.createdAt,
        lastSeenAt: item.updatedAt,
        ...parsed
      }
    })

    const riskAlerts = buildRiskAlerts({
      twoFactorEnabled: user.twoFactorEnabled,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      activeSessions: activeSessions.length,
      trustedDevices: trustedDevices.length
    })

    return NextResponse.json({
      profile: {
        email: user.email,
        twoFactorEnabled: user.twoFactorEnabled,
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: user.phoneVerified
      },
      activeSessions,
      trustedDevices,
      riskAlerts
    })
  } catch (error) {
    console.error('Failed to load trust center:', error)
    return NextResponse.json({ error: 'Failed to load trust center' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const action = typeof body.action === 'string' ? body.action : ''
    const targetId = typeof body.targetId === 'string' ? body.targetId : undefined

    if (!action) {
      return NextResponse.json({ error: 'Action is required' }, { status: 400 })
    }

    if (action === 'revoke-session' && targetId) {
      await prisma.session.deleteMany({
        where: {
          id: targetId,
          userId: session.user.id
        }
      })

      await logSecurityEvent(
        session.user.id,
        'SESSION_REVOKED',
        { resource: 'session', resourceId: targetId },
        'medium'
      )

      return NextResponse.json({ success: true })
    }

    if (action === 'revoke-all-sessions') {
      await prisma.session.deleteMany({ where: { userId: session.user.id } })

      await logSecurityEvent(
        session.user.id,
        'ALL_SESSIONS_REVOKED',
        { resource: 'session' },
        'high'
      )

      return NextResponse.json({ success: true })
    }

    if (action === 'remove-device' && targetId) {
      await prisma.pushSubscription.deleteMany({
        where: {
          id: targetId,
          userId: session.user.id
        }
      })

      await logSecurityEvent(
        session.user.id,
        'TRUSTED_DEVICE_REMOVED',
        { resource: 'pushSubscription', resourceId: targetId },
        'medium'
      )

      return NextResponse.json({ success: true })
    }

    if (action === 'remove-all-devices') {
      await prisma.pushSubscription.deleteMany({ where: { userId: session.user.id } })

      await logSecurityEvent(
        session.user.id,
        'ALL_TRUSTED_DEVICES_REMOVED',
        { resource: 'pushSubscription' },
        'high'
      )

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Failed to update trust center data:', error)
    return NextResponse.json({ error: 'Failed to update trust center data' }, { status: 500 })
  }
}
