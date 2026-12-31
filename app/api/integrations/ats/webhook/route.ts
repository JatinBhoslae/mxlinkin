export const runtime = 'nodejs'

import { createHmac } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { handleAtsWebhook, AtsProvider } from '@/lib/integrations/ats'

const VALID_PROVIDERS: AtsProvider[] = ['greenhouse', 'lever', 'workday', 'bamboohr']

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const providerParam = searchParams.get('provider')

  if (!providerParam || !VALID_PROVIDERS.includes(providerParam as AtsProvider)) {
    return NextResponse.json(
        { error: 'Invalid or missing provider' },
        { status: 400 })
  }

  const provider = providerParam as AtsProvider

  try {
    const payload = await req.json()

    // Verify webhook signature
    const signature = req.headers.get('x-webhook-signature') || req.headers.get('x-hub-signature-256')
    const webhookSecret = process.env.ATS_WEBHOOK_SECRET
    if (webhookSecret && signature) {
      const rawBody = JSON.stringify(payload)
      const expected = 'sha256=' + createHmac('sha256', webhookSecret).update(rawBody).digest('hex')
      if (signature !== expected) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
      }
    }

    await handleAtsWebhook(provider, payload)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('ATS webhook error:', error)
    return NextResponse.json(
        { error: 'Failed to process webhook' },
        { status: 500 })
  }
}
