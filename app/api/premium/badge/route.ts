import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/api-auth";

/**
 * GET /api/premium/badge
 * Get premium badge status for user
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const targetUserId = searchParams.get("userId") || session.user.id;

  const subscription = await prisma.subscription.findFirst({
    where: {
      userId: targetUserId,
      status: "ACTIVE",
      currentPeriodEnd: {
        gte: new Date()
      }
    },
    select: {
      tier: true,
      currentPeriodStart: true,
      currentPeriodEnd: true
    }
  });

  return NextResponse.json({
    hasBadge: !!subscription,
    tier: subscription?.tier || null,
    memberSince: subscription?.currentPeriodStart || null
  });
}

/**
 * POST /api/premium/badge/visibility
 * Toggle premium badge visibility on profile
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const bodySchema = z.object({
    showBadge: z.boolean()
  });

  const body = await req.json();
  const validation = bodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues  },
        { status: 400 }
      );
  }

  const { showBadge } = validation.data;

  return NextResponse.json({
    success: true,
    showBadge,
    message: "Preference stored client-side until server field available"
  });
}
