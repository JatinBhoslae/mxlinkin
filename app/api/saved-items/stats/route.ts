import { auth } from '@/lib/api-auth';
import { getSavedStats } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/saved-items/stats - Get saved items statistics for the current user
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stats = await getSavedStats(session.user.id);

    return NextResponse.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching saved stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
}
