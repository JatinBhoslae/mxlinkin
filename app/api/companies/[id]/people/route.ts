// QA remediation: company records, real posts/jobs/people and image handling.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { auth } from '@/lib/api-auth';
// QA remediation (GET): company records, real posts/jobs/people and image handling.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const company = await prisma.company.findUnique({ where: { id }, select: { name: true } });
  if (!company) return NextResponse.json({ error: 'Company not found' }, { status: 404 });
  const profiles = await prisma.profile.findMany({ where: { experiences: { some: { company: { equals: company.name, mode: 'insensitive' }, isCurrent: true } } }, select: { userId: true, headline: true, location: true, user: { select: { name: true, image: true } } }, take: 100 });
  const viewer = session?.user?.id;
  const connections = viewer ? await prisma.connection.findMany({ where: { OR: [{ fromUserId: viewer }, { toUserId: viewer }] }, select: { fromUserId: true, toUserId: true, status: true } }) : [];
  return NextResponse.json(profiles.filter(p => p.userId !== viewer).map(p => { const c = connections.find(c => c.fromUserId === p.userId || c.toUserId === p.userId); return { id: p.userId, name: p.user.name || 'Member', image: p.user.image || undefined, headline: p.headline || '', location: p.location || '', mutualConnections: 0, isConnected: c?.status === 'ACCEPTED', pending: c?.status === 'PENDING' } }));
}
