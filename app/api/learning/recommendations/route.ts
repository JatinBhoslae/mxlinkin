// Course Recommendations based on skill gaps
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }
  // Recommendations not yet implemented
  return NextResponse.json({ recommendations: [] }, { status: 200 });
}
