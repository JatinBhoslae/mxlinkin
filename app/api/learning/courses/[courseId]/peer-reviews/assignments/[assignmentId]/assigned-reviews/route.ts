// Peer Review - Assigned Reviews
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId, assignmentId } = await params;

    // Mock data - submissions assigned to this user for review
    return NextResponse.json({
      submissions: [], // No submissions assigned yet
    });
  } catch (error) {
    console.error('Error fetching assigned reviews:', error);
    return NextResponse.json(
        { error: 'Failed to fetch assigned reviews' },
        { status: 500 });
  }
}
