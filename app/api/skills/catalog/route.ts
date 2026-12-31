import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const skills = await prisma.skill.findMany({
    orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
    take: 200,
  });
  return NextResponse.json(skills);
}
