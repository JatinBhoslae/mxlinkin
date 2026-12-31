import { NextResponse } from 'next/server'
import { createECDH } from 'crypto'

export async function GET() {
  try {
    const privateKey = process.env.VAPID_PRIVATE_KEY
    if (!privateKey) return NextResponse.json({ error: 'Push notifications are not configured' }, { status: 503 })
    const ecdh = createECDH('prime256v1')
    ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'))
    return NextResponse.json({ publicKey: ecdh.getPublicKey().toString('base64url') }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Push notifications are not configured' }, { status: 503 })
  }
}
