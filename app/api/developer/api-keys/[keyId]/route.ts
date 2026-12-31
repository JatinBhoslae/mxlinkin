// Revoke API Key
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ keyId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { keyId } = await params;

  const apiKey = await prisma.apiKey.findUnique({
    where: { id: keyId }
  });

  if (!apiKey || apiKey.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'API key not found' },
        { status: 404 });
  }

  await prisma.apiKey.delete({
    where: { id: keyId }
  });

  return NextResponse.json({ success: true });
}
