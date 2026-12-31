import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import PDFDocument from 'pdfkit'
export const runtime='nodejs'
// QA: generate a real downloadable PDF for the signed-in member, with sidebar and flowing content.
export async function GET(){
 const session=await auth();const id=session?.user?.id;if(!id)return NextResponse.json({error:'Unauthorized'},{status:401});
 const user=await prisma.user.findUnique({where:{id},select:{name:true,email:true,profile:{include:{skills:true,experiences:{orderBy:{startDate:'desc'}},educations:{orderBy:{endDate:'desc'}}}}}});if(!user)return NextResponse.json({error:'Profile not found'},{status:404});
 const p=user.profile;const doc=new PDFDocument({size:'A4',margins:{top:42,bottom:45,left:218,right:32},bufferPages:true});
 const bytes:Buffer[]= [];const done=new Promise<Buffer>((resolve,reject)=>{doc.on('data',b=>bytes.push(b));doc.on('end',()=>resolve(Buffer.concat(bytes)));doc.on('error',reject)});
 const date=(v:Date|null|undefined)=>v?v.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}):'';
 const line=(t:string)=>{doc.font('Helvetica').fontSize(10).fillColor('#263238').text(t,{lineGap:3})};
 const heading=(t:string)=>{doc.moveDown(.7).font('Helvetica-Bold').fontSize(15).fillColor('#172b36').text(t).moveDown(.35)};
 doc.font('Helvetica-Bold').fontSize(25).fillColor('#172b36').text(user.name||'Member');if(p?.headline)line(p.headline);if(p?.location)line(p.location);
 if(p?.about||p?.bio){heading('About');line(p.about||p.bio||'')}
 if(p?.experiences.length){heading('Experience');for(const x of p.experiences){doc.font('Helvetica-Bold').fontSize(11).text(x.company);line(x.title);line([date(x.startDate),x.isCurrent?'Present':date(x.endDate)].filter(Boolean).join(' – '));if(x.location)line(x.location);if(x.description)line(x.description);doc.moveDown(.6)}}
 if(p?.educations.length){heading('Education');for(const x of p.educations){doc.font('Helvetica-Bold').fontSize(11).text(x.school);line([x.degree,x.fieldOfStudy].filter(Boolean).join(', '));const dates=[date(x.startDate),date(x.endDate)].filter(Boolean).join(' – ');if(dates)line(dates);doc.moveDown(.6)}}
 const range=doc.bufferedPageRange();for(let i=range.start;i<range.start+range.count;i++){doc.switchToPage(i);const h=doc.page.height;doc.save();doc.rect(0,0,188,h).fill('#283d48');doc.restore();if(i===range.start){const sidebar=(text:string,size=10)=>{doc.fillColor('#ffffff').font('Helvetica').fontSize(size).text(text.slice(0,180),{width:150,lineGap:2,height:60,ellipsis:true})};doc.x=20;doc.y=45;sidebar('Contact',14);doc.moveDown(.4);for(const t of [p?.contactPhone,p?.contactEmail||user.email,p?.website])if(t)sidebar(t);doc.moveDown(1);sidebar('Top Skills',14);doc.moveDown(.4);for(const skill of (p?.skills||[]).slice(0,8))sidebar(skill.name)}const old=doc.page.margins.bottom;doc.page.margins.bottom=0;doc.fillColor('#475569').fontSize(9).text(`Page ${i-range.start+1} of ${range.count}`,218,h-27,{width:doc.page.width-250,align:'center',lineBreak:false});doc.page.margins.bottom=old;}
 doc.end();const result=await done;return new NextResponse(new Uint8Array(result),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Profile.pdf"','Cache-Control':'private, no-store'}})
}
