import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { getUserPremiumTier } from "@/lib/premium-middleware";

// GET /api/premium - Get user's premium status and subscription
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        premiumTier: true,
        premiumExpiresAt: true
      }
    });

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: session.user.id,
        status: "ACTIVE"
      },
      orderBy: { createdAt: "desc" }
    });

    // Get InMail credits used this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const inmailCount = await prisma.message.count({
      where: {
        senderId: session.user.id,
        isInMail: true,
        sentAt: {
          gte: startOfMonth
        }
      }
    });

    const effectiveTier = await getUserPremiumTier();
    const isPremiumActive = effectiveTier !== "FREE";

    return NextResponse.json({
      premiumTier: effectiveTier,
      premiumExpiresAt: user?.premiumExpiresAt,
      isPremiumActive,
      subscription,
      features: getPremiumFeatures(effectiveTier),
      inmailCreditsUsed: inmailCount
    });
  } catch (error) {
    console.error("Error fetching premium status:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
    );
  }
}

// DELETE /api/premium - Cancel subscription
export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: session.user.id,
        status: "ACTIVE"
      }
    });

    if (!subscription) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    // Mark subscription to cancel at period end
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        cancelAtPeriodEnd: true,
        canceledAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: "Subscription will cancel at period end",
      cancelDate: subscription.currentPeriodEnd
    });
  } catch (error) {
    console.error("Error canceling subscription:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
    );
  }
}

function getPremiumFeatures(tier: string) {
  const features: Record<string, string[]> = {
    FREE: [
      "Basic profile",
      "Limited connections",
      "Basic job search",
      "Limited messaging",
    ],
    PREMIUM: [
      "See who viewed your profile",
      "InMail credits (5/month)",
      "Advanced job search filters",
      "Unlimited people browsing",
      "Premium badge",
      "Learning courses access",
    ],
    BUSINESS: [
      "All Premium features",
      "Business insights",
      "Advanced search filters",
      "InMail credits (15/month)",
      "Company analytics",
      "Team collaboration tools",
    ],
    SALES_NAVIGATOR: [
      "All Business features",
      "Lead recommendations",
      "Advanced lead search",
      "Real-time sales insights",
      "InMail credits (50/month)",
      "CRM integrations",
      "Account mapping",
    ],
    RECRUITER_LITE: [
      "All Premium features",
      "Candidate search",
      "InMail credits (30/month)",
      "Applicant tracking",
      "Job posting promotion",
      "Recruiter tools",
    ]
  };

  return features[tier] || features.FREE;
}
