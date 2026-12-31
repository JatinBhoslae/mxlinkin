// Admin Appeals List
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { authorizeAdmin } from '@/lib/admin-helpers';
import { AppealStatus } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const authError = authorizeAdmin(session);

    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status });
    }

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const where: { status?: AppealStatus } = {};
    if (statusParam && Object.values(AppealStatus).includes(statusParam as AppealStatus)) {
      where.status = statusParam as AppealStatus;
    }

    const appeals = await prisma.appeal.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true }
        },
        reviewedBy: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 200) : 50
    });

    return NextResponse.json({ appeals });
  } catch (error) {
    console.error('Error fetching appeals:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
