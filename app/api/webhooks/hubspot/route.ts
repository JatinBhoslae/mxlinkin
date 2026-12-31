import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

// POST /api/webhooks/hubspot - Inbound HubSpot webhook
export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get("x-hubspot-signature");
    const timestamp = req.headers.get("x-hubspot-request-timestamp");

    // Verify webhook signature
    const secretKey = process.env.HUBSPOT_WEBHOOK_SECRET || "";
    if (signature && secretKey && timestamp) {
      const signatureString = `${process.env.HUBSPOT_CLIENT_ID}${body}${timestamp}`;
      const expectedSignature = crypto
        .createHmac("sha256", secretKey)
        .update(signatureString)
        .digest("hex");

      if (signature !== expectedSignature) {
        return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
      }
    }

    const events = JSON.parse(body);

    for (const event of events) {
      const { eventType, data } = event;

      // Process HubSpot contact events
      if (
        eventType === "contact.creation" ||
        eventType === "contact.propertyChange"
      ) {
        const hsContactId = data.contactId;
        const userId = data.userId;

        if (!userId) continue;

        // Check if we have sync
        const existingSync = await prisma.crmSyncLog.findFirst({
          where: {
            userId,
            externalId: hsContactId,
            provider: "hubspot"
          }
        });

        if (!existingSync) {
          await prisma.crmSyncLog.create({
            data: {
              userId,
              provider: "hubspot",
              externalId: hsContactId,
              status: "synced",
              direction: "inbound"
            }
          });
        }
      } else if (eventType === "deal.creation" || eventType === "deal.update") {
        // Track deal creation from lead conversion
        const hsDealId = data.dealId;
        const userId = data.userId;

        if (!userId) continue;

        await prisma.crmSyncLog.create({
          data: {
            userId,
            provider: "hubspot",
            externalId: hsDealId,
            status: "synced",
            direction: "inbound",
            eventType: "deal_created"
          }
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error processing HubSpot webhook:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
