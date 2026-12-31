// QA remediation: article submission, suggestions and access to drafts.
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
// QA: limit autocomplete to accepted connections with explicitly shared contact emails; never expose login emails.
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const q = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, 100)
  if (q.length < 2) return NextResponse.json({ emails: [] })
  const id = session.user.id
  const connections = await prisma.connection.findMany({ where: { status: 'ACCEPTED', OR: [{fromUserId:id},{toUserId:id}] }, select: {fromUserId:true,toUserId:true} })
  const ids = connections.map(c => c.fromUserId === id ? c.toUserId : c.fromUserId)
  if (!ids.length) return NextResponse.json({ emails: [] })
  const rows = await prisma.profile.findMany({where:{userId:{in:ids},contactEmail:{contains:q,mode:'insensitive'}},select:{contactEmail:true,user:{select:{privacySettings:{select:{profileVisibility:true,extraPreferences:true}}}}},take:50})
  const emails = rows.flatMap(row=>{const settings=row.user.privacySettings;const extra=(settings?.extraPreferences||{}) as Record<string,unknown>;return row.contactEmail && settings && ['public','connections'].includes(settings.profileVisibility) && ['public','connections'].includes(String(extra.emailVisibility)) ? [row.contactEmail]:[]})
  return NextResponse.json({ emails: [...new Set(emails)].slice(0,10) }, {headers:{'Cache-Control':'private, no-store'}})
}
