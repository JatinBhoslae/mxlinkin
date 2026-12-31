import { auth } from "@/lib/api-auth";
import { NextResponse } from "next/server";

// GET /api/sales/integrations/crm - get CRM integration status
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    // In a real app, you'd fetch this from a CRM integrations table
    // For now, return a template response
    const crmIntegrations = {
      salesforce: {
        isConnected: false,
        status: "not_connected",
        lastSync: null,
        syncInterval: 3600, // seconds
      },
      hubspot: {
        isConnected: false,
        status: "not_connected",
        lastSync: null,
        syncInterval: 3600
      },
      pipedrive: {
        isConnected: false,
        status: "not_connected",
        lastSync: null,
        syncInterval: 3600
      }
    };

    return NextResponse.json(crmIntegrations);
  } catch (error) {
    console.error("Error fetching CRM integration status:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
