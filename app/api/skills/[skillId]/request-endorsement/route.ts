import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    success: true,
    requestedBy: session.user.id,
    requestedFrom: body?.userId ?? null,
  });
}
