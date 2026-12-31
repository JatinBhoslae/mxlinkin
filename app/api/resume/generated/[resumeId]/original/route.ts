import { auth } from '@/lib/api-auth'
import { NextResponse } from 'next/server'
import { originalResumeResponse } from '../../../_original'
import { getResumeOriginal } from '../../../_runtime'

export async function GET(_request: Request, { params }: { params: Promise<{ resumeId: string }> }) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeId } = await params
  const original = await getResumeOriginal(userId, resumeId)
  return original ? originalResumeResponse(original) : NextResponse.json({ error: 'Original file not found' }, { status: 404 })
}
