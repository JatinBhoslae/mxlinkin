// Review Appeal (Admin)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { authorizeAdmin } from '@/lib/admin-helpers';
import { AppealStatus } from '@prisma/client';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ appealId: string }> },
) {
  try {
    const session = await auth();
    const authError = authorizeAdmin(session);

    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status });
    }

    const { appealId } = await params;
    const { status, reviewerNotes } = await req.json();

    if (!status || !['APPROVED', 'REJECTED', 'UNDER_REVIEW'].includes(status)) {
      return NextResponse.json(
        { error: 'Valid status required (APPROVED, REJECTED, UNDER_REVIEW)' },
        { status: 400 }
      );
    }

    const existingAppeal = await prisma.appeal.findUnique({
      where: { id: appealId },
      select: { id: true }
    });

    if (!existingAppeal) {
      return NextResponse.json({ error: 'Appeal not found' }, { status: 404 });
    }

    const updatedAppeal = await prisma.appeal.update({
      where: { id: appealId },
      data: {
        status: status as AppealStatus,
        reviewerNotes: reviewerNotes || null,
        reviewedById: session?.user?.id,
        reviewedAt: status === 'UNDER_REVIEW' ? null : new Date()
      },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        },
        reviewedBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    return NextResponse.json({ appeal: updatedAppeal });
  } catch (error) {
    console.error('Error reviewing appeal:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
