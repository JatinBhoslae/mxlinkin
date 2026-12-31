export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isContactsImportEnabled } from '@/lib/feature-flags'

// Google Contacts import — requires Google OAuth with contacts.readonly scope
// Feature-gated: enable via admin → Feature Flags → Contacts Import
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!isContactsImportEnabled()) {
    return NextResponse.json({ error: 'Contacts import is currently disabled', enabled: false }, { status: 503 })
  }

  const clientId = process.env.GOOGLE_CLIENT_ID
  const redirectUri = process.env.GOOGLE_CONTACTS_REDIRECT_URI || `${process.env.NEXTAUTH_URL}/api/contacts/import/google/callback`

  if (!clientId) {
    return NextResponse.json({ error: 'Google OAuth not configured' }, { status: 503 })
  }

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/contacts.readonly')
  authUrl.searchParams.set('access_type', 'online')
  authUrl.searchParams.set('state', session.user.id) // CSRF protection

  return NextResponse.json({ authUrl: authUrl.toString() })
}
