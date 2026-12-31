import { auth } from "@/lib/api-auth";
import { getFeatureFlags } from "@/lib/feature-flags";
import { NextResponse } from "next/server";

/**
 * GET /api/feature-flags/calls
 * Returns the calls feature flag status for client-side gating.
 * Also checks if the current user has premium access when premiumOnly=true.
 */
export async function GET() {
  try {
    const flags = getFeatureFlags();
    const { enabled, premiumOnly } = flags.calls;

    if (!enabled) {
      return NextResponse.json(
        { enabled: false, premiumOnly: false, canUse: false },
        { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } }
      );
    }

    if (!premiumOnly) {
      return NextResponse.json(
        { enabled: true, premiumOnly: false, canUse: true },
        { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } }
      );
    }

    // premiumOnly=true — check if the user is on a paid tier
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { enabled: true, premiumOnly: true, canUse: false },
        { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } }
      );
    }

    // Import Prisma lazily to avoid edge-runtime issues
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { premiumTier: true },
    });

    const isPremium = user?.premiumTier != null && user.premiumTier !== "FREE";

    return NextResponse.json(
      { enabled: true, premiumOnly: true, canUse: isPremium },
      { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } }
    );
  } catch (error) {
    console.error("Error fetching calls feature flag:", error);
    // Fail open so calls still work if there's a DB hiccup
    return NextResponse.json(
      { enabled: true, premiumOnly: false, canUse: true },
      { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } }
    );
  }
}
