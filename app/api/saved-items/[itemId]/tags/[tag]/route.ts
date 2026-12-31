import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string; tag: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { itemId, tag } = await params;
  return NextResponse.json({ success: true, itemId, removedTag: tag });
}
