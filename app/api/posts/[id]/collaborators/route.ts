// QA remediation: post creation and collaborator consent.
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
// QA: show accepted attribution only for public posts; never disclose pending invitations.
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params
  const post=await prisma.post.findUnique({where:{id},select:{visibility:true,groupId:true,collaborations:{where:{status:'ACCEPTED',user:{status:'ACTIVE'}},select:{user:{select:{id:true,name:true}}}}}})
  return NextResponse.json({users:post?.visibility==='PUBLIC' && !post.groupId ? post.collaborations.map(c=>c.user):[]},{headers:{'Cache-Control':'no-store'}})
}
