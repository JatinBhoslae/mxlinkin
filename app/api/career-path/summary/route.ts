import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({
    totalPaths: 0,
    activeGoals: 0,
    completedMilestones: 0,
  });
}
