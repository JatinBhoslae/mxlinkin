import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/premium/subscribe - Subscribe to premium tier
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { tier, paymentMethodId } = body;

    const validTiers = [
      "PREMIUM",
      "BUSINESS",
      "SALES_NAVIGATOR",
      "RECRUITER_LITE",
    ];

    if (!tier || !validTiers.includes(tier)) {
      return NextResponse.json(
        { error: "Invalid tier" },
        { status: 400 });
    }

    // Check if user already has an active subscription
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        userId: session.user.id,
        status: "ACTIVE"
      }
    });

    if (existingSubscription) {
      return NextResponse.json(
        { error: "User already has an active subscription" },
        { status: 400 }
      );
    }

    // Calculate subscription period (monthly)
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    // Create subscription
    const subscription = await prisma.subscription.create({
      data: {
        userId: session.user.id,
        tier,
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        // In production, integrate with Stripe:
        // stripeCustomerId: stripeCustomer.id,
        // stripeSubscriptionId: stripeSubscription.id,
        // stripePriceId: stripePriceId
      }
    });

    // Update user's premium tier
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        premiumTier: tier
      }
    });

    return NextResponse.json({
      success: true,
      subscription,
      message: "Successfully subscribed to " + tier
    });
  } catch (error) {
    console.error("Error creating subscription:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
