import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/leads/[leadId]/activities - Add activity to lead
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> },
) {
  try {
    const { leadId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { activityType, content, metadata } = body;

    if (!activityType) {
      return NextResponse.json(
        { error: "activityType is required" },
        { status: 400 }
      );
    }

    // Verify lead belongs to user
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

    // Create activity
    const activity = await prisma.leadActivity.create({
      data: {
        leadId,
        performedById: session.user.id,
        activityType,
        content: content || null,
        metadata: metadata || {}
      },
      include: {
        performedBy: {
          select: {
            name: true,
            image: true
          }
        }
      }
    });

    // Update lastContactedAt if relevant activity type
    if (["email", "call", "meeting", "inmail"].includes(activityType)) {
      await prisma.lead.update({
        where: { id: leadId },
        data: { lastContactedAt: new Date() }
      });
    }

    return NextResponse.json(activity, { status: 201 });
  } catch (error) {
    console.error("Error creating activity:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/sales/leads/[leadId]/activities - Get lead activities
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> },
) {
  try {
    const { leadId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    // Verify lead belongs to user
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

    const activities = await prisma.leadActivity.findMany({
      where: { leadId },
      orderBy: { createdAt: "desc" },
      include: {
        performedBy: {
          select: {
            name: true,
            image: true
          }
        }
      }
    });

    return NextResponse.json({ activities });
  } catch (error) {
    console.error("Error fetching activities:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
