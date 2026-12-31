import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

// POST /api/webhooks/salesforce - Inbound Salesforce webhook
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { event, data, timestamp } = body;

    // Verify webhook signature - REQUIRED for all requests
    const signature = req.headers.get("x-salesforce-signature");
    const secretKey = process.env.SALESFORCE_WEBHOOK_SECRET;

    // Reject if no secret configured (should be set in production)
    if (!secretKey) {
      console.error('SALESFORCE_WEBHOOK_SECRET not configured');
      return NextResponse.json(
        { error: "Webhook not properly configured" },
        { status: 503 }
      );
    }

    // Reject if no signature provided
    if (!signature) {
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 401 }
      );
    }

    // Verify HMAC signature using timing-safe comparison
    const expectedSignature = crypto
      .createHmac("sha256", secretKey)
      .update(JSON.stringify(body))
      .digest("hex");

    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (signatureBuffer.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    // Process webhook events
    if (event === "lead.created" || event === "lead.updated") {
      // Map Salesforce lead to our system
      const sfLeadId = data.leadId;
      const userId = data.userId;

      if (!userId) {
        return NextResponse.json(
        { error: "User ID required" },
        { status: 400 }
      );
      }

      // Check if we already have this sync
      const existingSync = await prisma.crmSyncLog.findFirst({
        where: {
          userId,
          externalId: sfLeadId,
          provider: "salesforce"
        }
      });

      if (!existingSync && data.leadId) {
        // Create sync log
        await prisma.crmSyncLog.create({
          data: {
            userId,
            provider: "salesforce",
            externalId: sfLeadId,
            status: "synced",
            direction: "inbound"
          }
        });
      }
    } else if (event === "lead.converted") {
      // Update lead status in our system
      const sfLeadId = data.leadId;
      const userId = data.userId;

      const sync = await prisma.crmSyncLog.findFirst({
        where: {
          userId,
          externalId: sfLeadId,
          provider: "salesforce"
        }
      });

      if (sync?.leadId) {
        await prisma.lead.update({
          where: { id: sync.leadId },
          data: { status: "converted" }
        });
      }
    }

    return NextResponse.json({ success: true, eventId: crypto.randomUUID() });
  } catch (error) {
    console.error("Error processing Salesforce webhook:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
