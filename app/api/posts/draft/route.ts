import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
export async function GET() {
  const session = await auth(); if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const drafts = await prisma.$queryRaw<Array<{ content: string; visibility: string }>>`SELECT "content", "visibility" FROM "PersonalPostDraft" WHERE "userId" = ${session.user.id}::uuid`
  return NextResponse.json({ draft: drafts[0] || null }, { headers: { 'Cache-Control': 'private, no-store' } })
}
export async function PUT(req: Request) {
  const session = await auth(); if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  if (typeof body?.content !== 'string' || !body.content.trim() || body.content.length > 5000 || !['PUBLIC','CONNECTIONS','PRIVATE'].includes(body.visibility)) return NextResponse.json({ error: 'Invalid draft' }, { status: 400 })
  await prisma.$executeRaw`INSERT INTO "PersonalPostDraft" ("userId", "content", "visibility", "updatedAt") VALUES (${session.user.id}::uuid, ${body.content}, ${body.visibility}, CURRENT_TIMESTAMP) ON CONFLICT ("userId") DO UPDATE SET "content" = EXCLUDED."content", "visibility" = EXCLUDED."visibility", "updatedAt" = CURRENT_TIMESTAMP`
  return NextResponse.json({ saved: true })
}
export async function DELETE() {
  const session = await auth(); if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await prisma.$executeRaw`DELETE FROM "PersonalPostDraft" WHERE "userId" = ${session.user.id}::uuid`
  return NextResponse.json({ deleted: true })
}
