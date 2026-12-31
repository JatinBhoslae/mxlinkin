import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { syncJobsFromAts } from '@/lib/integrations/ats'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { companyId, provider } = await req.json()

    const synced = await syncJobsFromAts(companyId, provider)

    return NextResponse.json({ success: true, syncedJobs: synced })
  } catch (error) {
    console.error('ATS sync error:', error)
    return NextResponse.json(
        { error: 'Failed to sync jobs' },
        { status: 500 })
  }
}
