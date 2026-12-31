import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/prisma';
import { awardBadgeToUser, revokeBadgeFromUser, getUserBadges } from '@/lib/badge-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/badges/user/:userId - Get a user's badges
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const badges = await getUserBadges(userId);

    return NextResponse.json({
      success: true,
      data: badges
    });
  } catch (error) {
    console.error('Error fetching user badges:', error);
    return NextResponse.json(
      { error: 'Failed to fetch badges' },
      { status: 500 }
    );
  }
}
