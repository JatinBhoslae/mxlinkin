export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isContactsImportEnabled } from '@/lib/feature-flags'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.redirect(new URL('/auth/signin', req.url))

  if (!isContactsImportEnabled()) {
    return NextResponse.redirect(new URL('/network?error=contacts_import_disabled', req.url))
  }

  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  if (error) return NextResponse.redirect(new URL(`/network?error=${error}`, req.url))
  if (!code) return NextResponse.redirect(new URL('/network?error=missing_code', req.url))
  if (state !== session.user.id) return NextResponse.redirect(new URL('/network?error=invalid_state', req.url))

  try {
    // Exchange code for token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: process.env.GOOGLE_CONTACTS_REDIRECT_URI || `${process.env.NEXTAUTH_URL}/api/contacts/import/google/callback`,
        grant_type: 'authorization_code',
      }),
    })
    const tokenData = await tokenRes.json() as { access_token?: string }
    if (!tokenRes.ok) return NextResponse.redirect(new URL('/network?error=token_exchange_failed', req.url))

    // Fetch contacts from Google People API
    const contactsRes = await fetch(
      'https://people.googleapis.com/v1/people/me/connections?personFields=emailAddresses,names&pageSize=1000',
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
    )
    const contactsData = await contactsRes.json() as { connections?: { emailAddresses?: { value?: string }[] }[] }
    const connections = contactsData.connections ?? []

    const emails = connections
      .flatMap((c) => c.emailAddresses ?? [])
      .map((e) => e.value?.toLowerCase())
      .filter((e): e is string => !!e && e.includes('@'))

    const matchedUsers = await prisma.user.findMany({
      where: { email: { in: emails }, NOT: { id: session.user.id } },
      select: { id: true, name: true, email: true },
    })

    return NextResponse.redirect(new URL(`/network?contacts_import=google&matched=${matchedUsers.length}`, req.url))
  } catch (err) {
    console.error('Google contacts callback error:', err)
    return NextResponse.redirect(new URL('/network?error=contacts_import_failed', req.url))
  }
}
