// Delete Employee Highlight
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; highlightId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: companyId, highlightId } = await params;

  // Check if user is admin of this company
  const isAdmin = await prisma.companyAdmin.findFirst({
    where: {
      companyId,
      userId: session.user.id
    }
  });

  if (!isAdmin) {
    return NextResponse.json(
        { error: 'Must be company admin' },
        { status: 403 });
  }

  await prisma.employeeHighlight.delete({
    where: { id: highlightId }
  });

  return NextResponse.json({ success: true });
}
