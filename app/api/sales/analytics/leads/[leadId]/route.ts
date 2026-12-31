import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/analytics/leads/[leadId] - get lead-specific analytics
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { leadId } = await params;

    // Verify lead exists and user owns it
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      select: {
        id: true,
        savedById: true,
        createdAt: true,
        lastContactedAt: true,
        status: true,
        tags: true
      }
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 });
    }

    if (lead.savedById !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    // Get total activities
    const totalActivities = await prisma.leadActivity.count({
      where: { leadId }
    });

    // Get activities by type
    const activitiesByType = await prisma.leadActivity.groupBy({
      by: ["activityType"],
      where: { leadId },
      _count: true
    });

    // Get activity timeline (all activities with timestamps)
    const activityTimeline = await prisma.leadActivity.findMany({
      where: { leadId },
      select: {
        id: true,
        content: true,
        createdAt: true,
        performedBy: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      },

      orderBy: { createdAt: "desc" }
    });

    // Calculate engagement metrics
    const daysSinceCreated = Math.floor(
      (new Date().getTime() - lead.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    const daysSinceLastContact = lead.lastContactedAt
      ? Math.floor(
          (new Date().getTime() - lead.lastContactedAt.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      : null;

    const avgActivitiesPerWeek =
      daysSinceCreated > 0
        ? (totalActivities / daysSinceCreated) * 7
        : totalActivities;

    // Get lists this lead is in
    const leadLists = await prisma.leadListItem.findMany({
      where: { leadId },
      include: {
        leadList: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return NextResponse.json({
      leadInfo: {
        id: lead.id,
        status: lead.status,
        tags: lead.tags,
        createdAt: lead.createdAt,
        lastContactedAt: lead.lastContactedAt
      },
      engagement: {
        totalActivities,
        activitiesByType: activitiesByType.map((item) => ({
          type: item.activityType,
          count: item._count
        })),
        daysSinceCreated,
        daysSinceLastContact,
        avgActivitiesPerWeek: parseFloat(avgActivitiesPerWeek.toFixed(2))
      },
      activityTimeline,
      leadLists: leadLists.map((item) => item.leadList)
    });
  } catch (error) {
    console.error("Error fetching lead analytics:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
