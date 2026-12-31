import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

// Storage only: privacy controls must not be enabled until all access paths enforce them.
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`SELECT "profileVisibility", "showConnectionsToOthers", "showLastNameOnly", "allowMessagesFromAnyone", "showProfileViewers", "appearsInSearch" FROM "PrivacySettings" WHERE "userId" = ${session.user.id}::uuid`
    return NextResponse.json({ settings: rows[0] ?? null, enforcementAvailable: false })
  } catch {
    return NextResponse.json({ error: 'Privacy settings storage unavailable' }, { status: 503 })
  }
}

export async function PUT(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  if (!body || !['public', 'connections', 'private'].includes(body.profileVisibility) || ['showConnectionsToOthers','showLastNameOnly','allowMessagesFromAnyone','showProfileViewers','appearsInSearch'].some(key => typeof body[key] !== 'boolean')) return NextResponse.json({ error: 'Invalid privacy settings' }, { status: 400 })
  try {
    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      INSERT INTO "PrivacySettings" ("userId", "profileVisibility", "showConnectionsToOthers", "showLastNameOnly", "allowMessagesFromAnyone", "showProfileViewers", "appearsInSearch", "updatedAt")
      VALUES (${session.user.id}::uuid, ${body.profileVisibility}, ${body.showConnectionsToOthers}, ${body.showLastNameOnly}, ${body.allowMessagesFromAnyone}, ${body.showProfileViewers}, ${body.appearsInSearch}, CURRENT_TIMESTAMP)
      ON CONFLICT ("userId") DO UPDATE SET "profileVisibility" = EXCLUDED."profileVisibility", "showConnectionsToOthers" = EXCLUDED."showConnectionsToOthers", "showLastNameOnly" = EXCLUDED."showLastNameOnly", "allowMessagesFromAnyone" = EXCLUDED."allowMessagesFromAnyone", "showProfileViewers" = EXCLUDED."showProfileViewers", "appearsInSearch" = EXCLUDED."appearsInSearch", "updatedAt" = CURRENT_TIMESTAMP
      RETURNING "profileVisibility", "showConnectionsToOthers", "showLastNameOnly", "allowMessagesFromAnyone", "showProfileViewers", "appearsInSearch"
    `
    return NextResponse.json({ settings: rows[0] })
  } catch (error) {
    console.error('Privacy save failed:', error)
    return NextResponse.json({ error: 'Privacy settings could not be saved' }, { status: 500 })
  }
}
