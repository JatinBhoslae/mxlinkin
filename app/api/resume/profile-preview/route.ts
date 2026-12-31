import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getProfileDraft } from '../_draft'

export async function GET() {
  const userId = (await auth())?.user?.id
  if (!userId) return NextResponse.json({ error: 'Sign in to preview your profile.' }, { status: 401 })
  const profile = await getProfileDraft(userId)
  if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 })
  return NextResponse.json(profile, { headers: { 'Cache-Control': 'private, no-store' } })
}
