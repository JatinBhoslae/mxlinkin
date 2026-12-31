import { auth } from '@/lib/api-auth';
import { isAdminSession } from '@/lib/admin-helpers';
import { awardBadgeToUser, revokeBadgeFromUser } from '@/lib/badge-service';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/admin/badges/award - Award a badge to a user (admin only)
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || !isAdminSession(session)) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userId, badgeName, reason } = body;

    if (!userId || !badgeName) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, badgeName' },
        { status: 400 }
      );
    }

    const userBadge = await awardBadgeToUser(
      userId,
      badgeName,
      session.user.id,
      reason
    );

    if (!userBadge) {
      return NextResponse.json(
        { error: 'Badge not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: userBadge
    });
  } catch (error) {
    console.error('Error awarding badge:', error);
    return NextResponse.json(
      { error: 'Failed to award badge' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/badges/revoke - Revoke a badge from a user (admin only)
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || !isAdminSession(session)) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userId, badgeName } = body;

    if (!userId || !badgeName) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, badgeName' },
        { status: 400 }
      );
    }

    const success = await revokeBadgeFromUser(userId, badgeName);

    if (!success) {
      return NextResponse.json(
        { error: 'Badge not found or user does not have this badge' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Badge revoked successfully'
    });
  } catch (error) {
    console.error('Error revoking badge:', error);
    return NextResponse.json(
      { error: 'Failed to revoke badge' },
      { status: 500 }
    );
  }
}
