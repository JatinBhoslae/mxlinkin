import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const hashtags = await prisma.hashtag.findMany({
    orderBy: [{ usageCount: 'desc' }, { updatedAt: 'desc' }],
    take: 20,
  });
  return NextResponse.json(hashtags);
}
