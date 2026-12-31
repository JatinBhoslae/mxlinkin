// Employee Highlights
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: companyId } = await params;
  const { employeeId, title, description, highlightType } = await req.json();

  if (!employeeId || !title || !highlightType) {
    return NextResponse.json(
        { error: 'Employee ID, title, and highlight type required' },
        { status: 400 });
  }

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

  const highlight = await prisma.employeeHighlight.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      employeeId,
      title,
      description,
      highlightType
    }
  });

  return NextResponse.json(highlight);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: companyId } = await params;

    const highlights = await prisma.employeeHighlight.findMany({
      where: { companyId },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                photoUrl: true,
                headline: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(highlights);
  } catch (error) {
    console.error('Error fetching highlights:', error);
    return NextResponse.json(
      { error: 'Failed to fetch highlights' },
      { status: 500 }
    );
  }
}
