import { auth } from "@/lib/api-auth";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/campaigns/inmail - create InMail campaign
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      subject,
      message,
      leadIds,
      scheduleTime,
      followUpDays
    } = body;

    if (!name || !subject || !message || !leadIds || leadIds.length === 0) {
      return NextResponse.json(
        {
          error:
            "name, subject, message, and leadIds array are required"
        },
        { status: 400 }
      );
    }

    if (followUpDays && followUpDays < 1) {
      return NextResponse.json(
        { error: "followUpDays must be at least 1" },
        { status: 400 }
      );
    }

    // Create campaign record
    // In a real app, you'd have an InMailCampaign table
    const campaign = {
      id: `campaign-${Date.now()}`,
      createdBy: session.user.id,
      name,
      subject,
      message,
      recipientCount: leadIds.length,
      status: "draft",
      scheduledFor: scheduleTime ? new Date(scheduleTime) : new Date(),
      followUpDays: followUpDays || null,
      createdAt: new Date(),
      openRate: 0,
      replyRate: 0,
      sentCount: 0,
      openedCount: 0,
      repliedCount: 0
    };

    // Queue sending if scheduled for now or past
    if (!scheduleTime || new Date(scheduleTime) <= new Date()) {
      // In a real app, queue background job to send InMails
      campaign.status = "queued";
    }

    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    console.error("Error creating InMail campaign:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/sales/campaigns/inmail - list InMail campaigns
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    // In a real app, fetch from InMailCampaign table
    // For now, return mock data structure
    const campaigns = [
      {
        id: "campaign-1",
        name: "Tech Leaders Q1 Outreach",
        subject: "Exclusive opportunity for tech leaders",
        recipientCount: 45,
        status: "sent",
        scheduledFor: new Date("2025-01-20"),
        followUpDays: 7,
        sentCount: 45,
        openedCount: 23,
        repliedCount: 8,
        openRate: 0.51,
        replyRate: 0.18,
        createdAt: new Date("2025-01-15")
      }
    ];

    const filtered = status
      ? campaigns.filter((c) => c.status === status)
      : campaigns;

    return NextResponse.json({
      campaigns: filtered.slice(offset, offset + limit),
      pagination: {
        total: filtered.length,
        limit,
        offset,
        hasMore: offset + limit < filtered.length
      }
    });
  } catch (error) {
    console.error("Error fetching InMail campaigns:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
