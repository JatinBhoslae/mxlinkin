import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

// QA: settings storage is complete for these fields; privacy enforcement remains partial across access paths.
// QA remediation (GET): settings persistence and privacy limitations.
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`SELECT "profileVisibility", "showConnectionsToOthers", "showLastNameOnly", "allowMessagesFromAnyone", "showProfileViewers", "appearsInSearch", "extraPreferences" FROM "PrivacySettings" WHERE "userId" = ${session.user.id}::uuid`
    return NextResponse.json({ settings: rows[0] ?? null, enforcementAvailable: false })
  } catch {
    return NextResponse.json({ error: 'Privacy settings storage unavailable' }, { status: 503 })
  }
}

// QA remediation (PUT): settings persistence and privacy limitations.
export async function PUT(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  if (!body || !['public', 'connections', 'private'].includes(body.profileVisibility) || ['showConnectionsToOthers','showLastNameOnly','allowMessagesFromAnyone','showProfileViewers','appearsInSearch'].some(key => typeof body[key] !== 'boolean')) return NextResponse.json({ error: 'Invalid privacy settings' }, { status: 400 })
  const extra: Record<string, string | boolean> = {}
  const allowedVisibility: Record<string, string[]> = { photoVisibility: ['public','connections','network'], emailVisibility: ['public','connections','private'], phoneVisibility: ['connections','private'], birthdayVisibility: ['connections','private'], locationVisibility: ['public','connections','private'], experienceVisibility: ['public','connections','private'], connectionsVisibility: ['public','connections','private'], activityVisibility: ['public','connections','private'] }
  for (const [key, values] of Object.entries(allowedVisibility)) { if (body.extraPreferences?.[key] !== undefined) { if (!values.includes(body.extraPreferences[key])) return NextResponse.json({ error: 'Invalid visibility setting' }, { status: 400 }); extra[key] = body.extraPreferences[key] } }
  for (const key of ['showActiveStatus','shareDataForAds','shareDataForResearch','loginAlerts']) { if (body.extraPreferences?.[key] !== undefined) { if (typeof body.extraPreferences[key] !== 'boolean') return NextResponse.json({ error: 'Invalid setting' }, { status: 400 }); extra[key] = body.extraPreferences[key] } }
  try {
    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      INSERT INTO "PrivacySettings" ("userId", "profileVisibility", "showConnectionsToOthers", "showLastNameOnly", "allowMessagesFromAnyone", "showProfileViewers", "appearsInSearch", "extraPreferences", "updatedAt")
      VALUES (${session.user.id}::uuid, ${body.profileVisibility}, ${body.showConnectionsToOthers}, ${body.showLastNameOnly}, ${body.allowMessagesFromAnyone}, ${body.showProfileViewers}, ${body.appearsInSearch}, ${JSON.stringify(extra)}::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT ("userId") DO UPDATE SET "profileVisibility" = EXCLUDED."profileVisibility", "showConnectionsToOthers" = EXCLUDED."showConnectionsToOthers", "showLastNameOnly" = EXCLUDED."showLastNameOnly", "allowMessagesFromAnyone" = EXCLUDED."allowMessagesFromAnyone", "showProfileViewers" = EXCLUDED."showProfileViewers", "appearsInSearch" = EXCLUDED."appearsInSearch", "extraPreferences" = EXCLUDED."extraPreferences", "updatedAt" = CURRENT_TIMESTAMP
      RETURNING "profileVisibility", "showConnectionsToOthers", "showLastNameOnly", "allowMessagesFromAnyone", "showProfileViewers", "appearsInSearch", "extraPreferences"
    `
    return NextResponse.json({ settings: rows[0] })
  } catch (error) {
    console.error('Privacy save failed:', error)
    return NextResponse.json({ error: 'Privacy settings could not be saved' }, { status: 500 })
  }
}
