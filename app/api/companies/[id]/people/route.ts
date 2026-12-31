import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const admins = await prisma.companyAdmin.findMany({
    where: { companyId: id },
    include: { user: { select: { id: true, name: true, image: true } } },
    take: 100,
  });
  return NextResponse.json(admins.map((item) => item.user));
}
