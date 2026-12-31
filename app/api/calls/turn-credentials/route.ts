export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isWebrtcTurnEnabled } from '@/lib/feature-flags'
import { createHmac } from 'crypto'

const STUN_FALLBACK = [{ urls: 'stun:stun.l.google.com:19302' }]

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isWebrtcTurnEnabled()) {
    return NextResponse.json({
      enabled: false,
      iceServers: STUN_FALLBACK,
      message: 'TURN server not enabled; using STUN only',
    })
  }

  const turnUrl = process.env.TURN_SERVER_URL
  const turnSecret = process.env.TURN_SECRET // coturn shared secret for HMAC auth
  const turnUsername = process.env.TURN_USERNAME
  const turnCredential = process.env.TURN_CREDENTIAL

  if (!turnUrl) {
    return NextResponse.json({
      enabled: false,
      iceServers: STUN_FALLBACK,
      message: 'TURN server URL not configured',
    })
  }

  // Time-limited HMAC credentials (coturn --use-auth-secret mode)
  if (turnSecret) {
    const ttl = 3600 // 1 hour
    const timestamp = Math.floor(Date.now() / 1000) + ttl
    const username = `${timestamp}:${session.user.id}`
    const hmac = createHmac('sha1', turnSecret)
    hmac.update(username)
    const credential = hmac.digest('base64')

    return NextResponse.json(
      {
        enabled: true,
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: turnUrl, username, credential },
        ],
        expiresAt: new Date(timestamp * 1000).toISOString(),
      },
      { headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' } }
    )
  }

  // Static credentials (simpler TURN setups without HMAC)
  if (turnUsername && turnCredential) {
    return NextResponse.json(
      {
        enabled: true,
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: turnUrl, username: turnUsername, credential: turnCredential },
        ],
      },
      { headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' } }
    )
  }

  return NextResponse.json({
    enabled: false,
    iceServers: STUN_FALLBACK,
    message: 'TURN credentials not configured',
  })
}
