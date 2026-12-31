import { getAllBadges, getBadgesByType } from '@/lib/badge-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/badges - Get all badges
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const badgeType = searchParams.get('type');

    let badges;
    if (badgeType) {
      badges = await getBadgesByType(badgeType as any);
    } else {
      badges = await getAllBadges();
    }

    return NextResponse.json({
      success: true,
      data: badges
    });
  } catch (error) {
    console.error('Error fetching badges:', error);
    return NextResponse.json(
      { error: 'Failed to fetch badges' },
      { status: 500 }
    );
  }
}
