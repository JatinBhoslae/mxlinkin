import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { itemId } = await params;
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({ success: true, itemId, tag: body?.tag || null });
}
