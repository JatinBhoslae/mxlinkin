import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

// QA remediation (GET): company records, real posts/jobs/people and image handling.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const jobs = await prisma.companyJob.findMany({
    where: { companyId: id, status: 'OPEN' },
    include: { _count: { select: { applications: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return NextResponse.json(jobs);
}
