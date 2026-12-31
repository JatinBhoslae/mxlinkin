import { auth } from "@/lib/api-auth";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/integrations/crm/[provider]/connect - initiate CRM OAuth
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { provider } = await params;

    // Validate provider
    const validProviders = ["salesforce", "hubspot", "pipedrive"];
    if (!validProviders.includes(provider)) {
      return NextResponse.json(
        { error: "Invalid CRM provider" },
        { status: 400 }
      );
    }

    // In a real implementation, generate OAuth authorization URLs
    const oauthUrls: Record<string, string> = {
      salesforce: `https://login.salesforce.com/services/oauth2/authorize?client_id=${process.env.SALESFORCE_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_APP_URL}/api/sales/integrations/crm/salesforce/callback&response_type=code`,
      hubspot: `https://app.hubspot.com/oauth/authorize?client_id=${process.env.HUBSPOT_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_APP_URL}/api/sales/integrations/crm/hubspot/callback&scope=crm.objects.contacts.read crm.objects.deals.read`,
      pipedrive: `https://oauth.pipedrive.com/oauth/authorize?client_id=${process.env.PIPEDRIVE_CLIENT_ID}&redirect_uri=${process.env.NEXT_PUBLIC_APP_URL}/api/sales/integrations/crm/pipedrive/callback`
    };

    return NextResponse.json({
      provider,
      authUrl: oauthUrls[provider],
      message: "Redirect user to this URL to authorize CRM integration"
    });
  } catch (error) {
    console.error("Error initiating CRM OAuth:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
