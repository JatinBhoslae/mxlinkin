import { auth } from "@/lib/api-auth";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/campaigns/inmail/[campaignId] - get campaign details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { campaignId } = await params;

    // In a real app, fetch from InMailCampaign table
    const campaign = {
      id: campaignId,
      name: "Tech Leaders Q1 Outreach",
      subject: "Exclusive opportunity for tech leaders",
      message:
        "We're looking for talented tech leaders to join our growing team...",
      recipientCount: 45,
      status: "sent",
      scheduledFor: new Date("2025-01-20"),
      followUpDays: 7,
      sentCount: 45,
      openedCount: 23,
      repliedCount: 8,
      openRate: 0.51,
      replyRate: 0.18,
      createdAt: new Date("2025-01-15"),
      updatedAt: new Date("2025-01-25"),
      recipients: [
        {
          leadId: "lead-1",
          status: "delivered",
          opened: true,
          openedAt: new Date("2025-01-21"),
          replied: true,
          repliedAt: new Date("2025-01-22")
        }
      ],
      analytics: {
        byDay: [
          { date: "2025-01-20", sent: 45, opens: 5 },
          { date: "2025-01-21", sent: 0, opens: 18 }
        ]
      }
    };

    return NextResponse.json(campaign);
  } catch (error) {
    console.error("Error fetching InMail campaign:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PATCH /api/sales/campaigns/inmail/[campaignId] - update campaign
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { campaignId } = await params;
    const body = await req.json();
    const { status, name, subject } = body;

    // Validate status transitions
    const validStatuses = [
      "draft",
      "scheduled",
      "queued",
      "sending",
      "sent",
      "paused",
      "cancelled",
    ];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    // In a real app, update the campaign
    const updatedCampaign = {
      id: campaignId,
      name: name || "Tech Leaders Q1 Outreach",
      subject: subject || "Exclusive opportunity for tech leaders",
      status: status || "sent",
      updatedAt: new Date()
    };

    return NextResponse.json(updatedCampaign);
  } catch (error) {
    console.error("Error updating InMail campaign:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/sales/campaigns/inmail/[campaignId] - delete campaign
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { campaignId } = await params;

    // In a real app, delete the campaign (cascade to recipients)
    // Only drafts and scheduled campaigns can be deleted
    // Can't delete sent, sending, or queued campaigns

    return NextResponse.json({ success: true, id: campaignId });
  } catch (error) {
    console.error("Error deleting InMail campaign:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
