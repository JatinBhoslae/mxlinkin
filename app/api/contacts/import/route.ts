export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { isContactsImportEnabled, getFeatureFlags } from '@/lib/feature-flags'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const enabled = isContactsImportEnabled()
  const flags = getFeatureFlags()

  return NextResponse.json({
    enabled,
    supportedProviders: enabled ? (flags.contactsImport?.supportedProviders ?? []) : [],
    message: enabled ? 'Contacts import is available' : 'Contacts import is currently disabled',
  })
}
