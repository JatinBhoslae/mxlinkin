import { auth } from "@/lib/api-auth";
import { isAdminSession } from "@/lib/admin-helpers";
import { getFeatureFlags } from "@/lib/feature-flags";
import { saveFeatureFlagsOverrides } from "@/lib/feature-flags-store";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/admin/feature-flags
 * Returns current feature flags configuration
 * 
 * POST /api/admin/feature-flags
 * Updates feature flags (admin only)
 */

export async function GET() {
  try {
    const session = await auth();
    
    // Verify admin access
    if (!isAdminSession(session)) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const flags = getFeatureFlags();
    
    return NextResponse.json(flags, { headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate"
      }
    });
  } catch (error) {
    console.error("Error fetching feature flags:", error);
    return NextResponse.json(
      { error: "Failed to fetch feature flags" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    // Verify admin access
    if (!isAdminSession(session)) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate that at least one flag is provided
    const knownKeys = ['redis', 'email', 'liveStreaming', 'contactsImport', 'webrtcTurn', 'videoProcessing', 'calls'];
    const hasKnownKey = knownKeys.some(k => body[k] !== undefined);
    if (!hasKnownKey) {
      return NextResponse.json(
        { error: "Invalid feature flags structure: no recognized flags provided" },
        { status: 400 }
      );
    }

    console.log("Feature flags update requested:", {
      redis: body.redis?.enabled,
      email: body.email?.enabled,
      provider: body.email?.provider,
      liveStreaming: body.liveStreaming?.enabled,
      contactsImport: body.contactsImport?.enabled,
      calls: body.calls?.enabled,
      callsPremiumOnly: body.calls?.premiumOnly,
    });

    const overrides: Parameters<typeof saveFeatureFlagsOverrides>[0] = {};

    if (body.redis !== undefined) {
      overrides.redis = { enabled: Boolean(body.redis.enabled) };
    }

    if (body.email !== undefined) {
      overrides.email = {
        enabled: Boolean(body.email.enabled),
        provider: body.email.provider,
      };
    }

    if (body.liveStreaming !== undefined) {
      overrides.liveStreaming = { enabled: Boolean(body.liveStreaming.enabled) };
    }

    if (body.contactsImport !== undefined) {
      overrides.contactsImport = {
        enabled: Boolean(body.contactsImport.enabled),
        ...(Array.isArray(body.contactsImport.supportedProviders) && {
          supportedProviders: body.contactsImport.supportedProviders,
        }),
      };
    }

    if (body.webrtcTurn !== undefined) {
      overrides.webrtcTurn = {
        enabled: Boolean(body.webrtcTurn.enabled),
        ...(Array.isArray(body.webrtcTurn.stunServers) && {
          stunServers: body.webrtcTurn.stunServers,
        }),
      };
    }

    if (body.videoProcessing !== undefined) {
      overrides.videoProcessing = {
        enabled: Boolean(body.videoProcessing.enabled),
        ...(typeof body.videoProcessing.maxFileSizeMB === 'number' && {
          maxFileSizeMB: body.videoProcessing.maxFileSizeMB,
        }),
        ...(Array.isArray(body.videoProcessing.acceptedFormats) && {
          acceptedFormats: body.videoProcessing.acceptedFormats,
        }),
      };
    }

    if (body.calls !== undefined) {
      overrides.calls = {
        enabled: Boolean(body.calls.enabled),
        premiumOnly: Boolean(body.calls.premiumOnly),
      };
    }

    await saveFeatureFlagsOverrides(overrides);

    if (body.redis !== undefined) {
      process.env.FEATURE_REDIS_ENABLED = String(Boolean(body.redis.enabled));
    }
    if (body.email !== undefined) {
      process.env.FEATURE_EMAIL_ENABLED = String(Boolean(body.email.enabled));
      process.env.EMAIL_PROVIDER = String(body.email.provider || "smtp");
    }
    if (body.liveStreaming !== undefined) {
      process.env.LIVE_STREAMING_ENABLED = String(Boolean(body.liveStreaming.enabled));
    }

    if (body.contactsImport !== undefined) {
      process.env.CONTACTS_IMPORT_ENABLED = String(Boolean(body.contactsImport.enabled));
    }

    if (body.webrtcTurn !== undefined) {
      process.env.WEBRTC_TURN_ENABLED = String(Boolean(body.webrtcTurn.enabled));
    }

    if (body.videoProcessing !== undefined) {
      process.env.VIDEO_PROCESSING_ENABLED = String(Boolean(body.videoProcessing.enabled));
    }

    if (body.calls !== undefined) {
      process.env.CALLS_ENABLED = String(Boolean(body.calls.enabled));
      process.env.CALLS_PREMIUM_ONLY = String(Boolean(body.calls.premiumOnly));
    }

    // Return the updated flags
    return NextResponse.json(
      {
        success: true,
        message:
          "Feature flags updated. Redis changes take effect after server restart; other flags apply to new requests.",
        flags: body
      },
      {
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate"
        }
      }
    );
  } catch (error) {
    console.error("Error updating feature flags:", error);
    return NextResponse.json(
      { error: "Failed to update feature flags" },
      { status: 500 }
    );
  }
}
