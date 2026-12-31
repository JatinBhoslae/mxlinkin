import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/crm/sync - Sync lead to CRM
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { leadId, provider } = body;

    if (!leadId || !provider) {
      return NextResponse.json(
        { error: "Lead ID and provider required" },
        { status: 400 }
      );
    }

    // Verify lead ownership
    const lead = await prisma.lead.findFirst({
      where: {
        id: leadId,
        savedById: session.user.id
      }
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 });
    }

    // Get CRM configuration
    const crmConfig = await prisma.crmIntegration.findFirst({
      where: {
        userId: session.user.id,
        provider
      }
    });

    if (!crmConfig) {
      return NextResponse.json(
        { error: `${provider} not configured` },
        { status: 400 },
      );
    }

    // Simulate CRM sync based on provider
    let externalId: string = "";
    let syncStatus: string = "pending";

    if (provider === "salesforce") {
      // In production: Make actual API call to Salesforce
      externalId = `sf_${leadId}_${Date.now()}`;
      syncStatus = "synced";

      // Log sync
      await prisma.crmSyncLog.create({
        data: {
          userId: session.user.id,
          leadId,
          provider,
          externalId,
          status: "success",
          direction: "outbound"
        }
      });
    } else if (provider === "hubspot") {
      // In production: Make actual API call to HubSpot
      externalId = `hubspot_${leadId}_${Date.now()}`;
      syncStatus = "synced";

      await prisma.crmSyncLog.create({
        data: {
          userId: session.user.id,
          leadId,
          provider,
          externalId,
          status: "success",
          direction: "outbound"
        }
      });
    } else {
      return NextResponse.json(
        { error: "Unsupported CRM provider" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      leadId,
      provider,
      externalId,
      syncStatus,
      syncedAt: new Date()
    });
  } catch (error) {
    console.error("Error syncing to CRM:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/crm/sync - Get sync status
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const leadId = searchParams.get("leadId");

    const logs = await prisma.crmSyncLog.findMany({
      where: {
        userId: session.user.id,
        ...(leadId && { leadId })
      },

      orderBy: { createdAt: "desc" },
      take: 50
    });

    return NextResponse.json({ syncLogs: logs });
  } catch (error) {
    console.error("Error fetching sync logs:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
