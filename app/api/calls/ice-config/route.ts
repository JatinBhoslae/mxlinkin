export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isWebrtcTurnEnabled, getFeatureFlags } from '@/lib/feature-flags'

interface IceServer {
  urls: string | string[]
  username?: string
  credential?: string
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const flags = getFeatureFlags()
  const stunServers: string[] =
    (flags.webrtcTurn as { stunServers?: string[] } | undefined)?.stunServers ??
    ['stun:stun.l.google.com:19302']

  const iceServers: IceServer[] = stunServers.map((url) => ({ urls: url }))

  if (isWebrtcTurnEnabled()) {
    const turnUrl = process.env.TURN_SERVER_URL
    const turnUsername = process.env.TURN_USERNAME
    const turnCredential = process.env.TURN_CREDENTIAL

    if (turnUrl && turnUsername && turnCredential) {
      iceServers.push({
        urls: turnUrl,
        username: turnUsername,
        credential: turnCredential,
      })
    }
  }

  return NextResponse.json(
    {
      iceServers,
      turnEnabled: isWebrtcTurnEnabled(),
      iceTransportPolicy: 'all', // set to 'relay' to force TURN-only
    },
    {
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
    }
  )
}
