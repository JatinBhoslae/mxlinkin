// QA remediation: consent-based personal post collaboration.
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
// QA: return only the signed-in account's connections and own invitations.
export async function GET(req: NextRequest) {
  const session=await auth(); const id=session?.user?.id
  if(!id) return NextResponse.json({error:'Unauthorized'},{status:401})
  // QA: return invitation status only to its recipient, for notification action buttons.
  const postId=req.nextUrl.searchParams.get('postId');
  if(postId){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId))return NextResponse.json({error:'Invalid post'},{status:400}); const invite=await prisma.postCollaboration.findUnique({where:{postId_userId:{postId,userId:id}},select:{status:true,post:{select:{visibility:true}}}});return NextResponse.json({status:invite?.post.visibility==='PUBLIC'?invite.status:'UNAVAILABLE'},{headers:{'Cache-Control':'private, no-store'}})}
  if(req.nextUrl.searchParams.get('mode')==='connections') {
    const q=(req.nextUrl.searchParams.get('q')||'').trim().slice(0,80)
    const edges=await prisma.connection.findMany({where:{status:'ACCEPTED',OR:[{fromUserId:id},{toUserId:id}]},select:{fromUserId:true,toUserId:true}})
    const ids=edges.map(e=>e.fromUserId===id?e.toUserId:e.fromUserId)
    const users=await prisma.user.findMany({where:{id:{in:ids},status:'ACTIVE',name:{contains:q,mode:'insensitive'}},select:{id:true,name:true},take:20})
    return NextResponse.json({users},{headers:{'Cache-Control':'private, no-store'}})
  }
  const received=await prisma.postCollaboration.findMany({where:{userId:id},include:{post:{select:{id:true,content:true,visibility:true,author:{select:{id:true,name:true}}}}},orderBy:{createdAt:'desc'},take:100})
  const sent=await prisma.postCollaboration.findMany({where:{post:{authorId:id}},include:{user:{select:{id:true,name:true}},post:{select:{id:true,content:true,visibility:true}}},orderBy:{createdAt:'desc'},take:100})
  const visibleReceived=received.map(row=>row.post.visibility==='PUBLIC'?row:{...row,post:{...row.post,content:'This post is no longer public.'}})
  return NextResponse.json({received:visibleReceived,sent},{headers:{'Cache-Control':'private, no-store'}})
}
// QA: the invited member alone accepts/declines; author may revoke and member may withdraw.
export async function PATCH(req: Request) {
  const session=await auth(); const id=session?.user?.id
  if(!id) return NextResponse.json({error:'Unauthorized'},{status:401})
  const body=await req.json().catch(()=>null)
  if(!body || typeof body.postId!=='string' || typeof body.userId!=='string' || !['ACCEPTED','DECLINED','WITHDRAWN'].includes(body.status)) return NextResponse.json({error:'Invalid action'},{status:400})
  const row=await prisma.postCollaboration.findUnique({where:{postId_userId:{postId:body.postId,userId:body.userId}},include:{post:{select:{authorId:true,visibility:true}}}})
  if(!row) return NextResponse.json({error:'Invitation not found'},{status:404})
  const own=row.userId===id, author=row.post.authorId===id
  const permitted=(own && row.status==='PENDING' && ['ACCEPTED','DECLINED'].includes(body.status) && (body.status!=='ACCEPTED'||row.post.visibility==='PUBLIC')) || ((own||author) && body.status==='WITHDRAWN' && ['PENDING','ACCEPTED'].includes(row.status))
  if(!permitted) return NextResponse.json({error:'This invitation cannot be changed.'},{status:403})
  const updated=await prisma.postCollaboration.updateMany({where:{postId:row.postId,userId:row.userId,status:row.status},data:{status:body.status}})
  return updated.count ? NextResponse.json({saved:true}) : NextResponse.json({error:'Invitation changed; refresh and retry.'},{status:409})
}
