// QA remediation: account-scoped draft persistence.
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// QA: retrieve an account's own draft and resolve only attachments still owned by that account.
export async function GET() {
  const session = await auth(); if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const draft = await prisma.personalPostDraft.findUnique({where:{userId:session.user.id}})
  const uploads = draft && draft.mediaIds.length ? await prisma.upload.findMany({where:{userId:session.user.id,id:{in:draft.mediaIds}}}) : []
  const media = (draft?.mediaIds || []).flatMap(id=>{const u=uploads.find(item=>item.id===id);return u?[{id:u.id,url:u.filepath,mimeType:u.mimeType,size:u.size,fileType:u.fileType,filename:u.filename}]:[]})
  return NextResponse.json({ draft: draft ? {...draft,media} : null }, { headers: { 'Cache-Control': 'private, no-store' } })
}
// QA: persist text, visibility, owned attachments and schedule without creating a post.
export async function PUT(req: Request) {
  const session = await auth(); if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => null)
  const mediaIds: string[] = Array.isArray(body?.media) ? [...new Set<string>(body.media)] : []
  if (typeof body?.content !== 'string' || (!body.content.trim() && !mediaIds.length) || body.content.length > 5000 || !['PUBLIC','CONNECTIONS','PRIVATE'].includes(body.visibility) || mediaIds.length > 20 || mediaIds.some(id=>typeof id !== 'string' || !uuid.test(id))) return NextResponse.json({ error: 'Invalid draft' }, { status: 400 })
  const schedule = body.scheduledFor || null
  if (schedule !== null && (typeof schedule !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(schedule) || !Number.isFinite(Date.parse(schedule)))) return NextResponse.json({error:'Choose a valid scheduled time or remove the schedule.'},{status:400})
  if (mediaIds.length && await prisma.upload.count({where:{userId:session.user.id,id:{in:mediaIds}}}) !== mediaIds.length) return NextResponse.json({error:'One or more attachments could not be verified. Remove them and try again.'},{status:400})
  const data={content:body.content,visibility:body.visibility,mediaIds,scheduledFor:schedule}
  await prisma.personalPostDraft.upsert({where:{userId:session.user.id},create:{userId:session.user.id,...data},update:data})
  return NextResponse.json({ saved: true })
}
// QA: delete only the signed-in account's draft.
export async function DELETE() {
  const session = await auth(); if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await prisma.personalPostDraft.deleteMany({where:{userId:session.user.id}})
  return NextResponse.json({ deleted: true })
}
