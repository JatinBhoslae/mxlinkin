import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getResume } from '../../../_runtime'

export async function GET(_request: Request, { params }: { params: Promise<{ resumeId: string }> }) {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { resumeId } = await params
  if (!await getResume(userId, resumeId)) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
  return NextResponse.json({ url: `/api/resume/generated/${resumeId}/download/file` })
}
