import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { saveAtsIntegration, getAtsIntegration, syncJobsFromAts, disconnectAts } from '@/lib/integrations/ats'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const companyId = searchParams.get('companyId')
  const provider = searchParams.get('provider') as any

  if (!companyId || !provider) {
    return NextResponse.json(
        { error: 'Company ID and provider required' },
        { status: 400 })
  }

  try {
    const integration = await getAtsIntegration(companyId, provider)
    return NextResponse.json({
      connected: !!integration,
      provider: integration?.provider,
      lastSyncAt: integration?.lastSyncAt
    })
  } catch (error) {
    console.error('ATS integration fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch integration' },
        { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { companyId, provider, apiKey, webhookUrl, fieldMappings } = await req.json()

    await saveAtsIntegration(companyId, provider, apiKey, webhookUrl, fieldMappings)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('ATS integration save error:', error)
    return NextResponse.json(
        { error: 'Failed to save integration' },
        { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const companyId = searchParams.get('companyId')
  const provider = searchParams.get('provider') as any

  if (!companyId || !provider) {
    return NextResponse.json(
        { error: 'Company ID and provider required' },
        { status: 400 })
  }

  try {
    await disconnectAts(companyId, provider)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('ATS disconnect error:', error)
    return NextResponse.json(
        { error: 'Failed to disconnect' },
        { status: 500 })
  }
}
