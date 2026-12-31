export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isContactsImportEnabled } from '@/lib/feature-flags'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!isContactsImportEnabled()) {
    return NextResponse.json({ error: 'Contacts import is currently disabled', enabled: false }, { status: 503 })
  }

  const clientId = process.env.AZURE_AD_CLIENT_ID
  const redirectUri = process.env.OUTLOOK_CONTACTS_REDIRECT_URI || `${process.env.NEXTAUTH_URL}/api/contacts/import/outlook/callback`

  if (!clientId) {
    return NextResponse.json({ error: 'Microsoft OAuth not configured' }, { status: 503 })
  }

  const authUrl = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', 'https://graph.microsoft.com/Contacts.Read offline_access')
  authUrl.searchParams.set('state', session.user.id)

  return NextResponse.json({ authUrl: authUrl.toString() })
}
