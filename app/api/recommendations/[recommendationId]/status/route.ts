import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  return NextResponse.json({ success: true, status: body?.status ?? 'updated' });
}
