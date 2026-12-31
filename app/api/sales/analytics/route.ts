import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const teamId = searchParams.get("teamId");
    const period = searchParams.get("period") || "30"; // days
    const periodDays = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodDays);

    // Determine which leads to analyze
    let whereClause: any = {};
    if (teamId) {
      // Check team access
      const isMember = await prisma.teamMember.findFirst({
        where: {
          teamId,
          userId: session.user.id
        }
      });

      if (!isMember) {
        return NextResponse.json(
        { error: "Team not found or unauthorized" },
        { status: 403 }
      );
      }

      whereClause = {
        sharedLeads: {
          some: { teamId }
        }
      };
    } else {
      // Personal leads
      whereClause = {
        savedById: session.user.id
      };
    }

    // Fetch all relevant leads
    const leads = await prisma.lead.findMany({
      where: whereClause,
      include: {
        activities: {
          where: {
            createdAt: {
              gte: startDate
            }
          }
        }
      }
    });

    // Calculate KPIs
    const totalLeads = leads.length;
    const hotLeads = leads.filter((l) => l.priority === "hot").length;
    const warmLeads = leads.filter((l) => l.priority === "warm").length;
    const coldLeads = leads.filter((l) => l.priority === "cold").length;

    const convertedLeads = leads.filter((l) => l.status === "converted").length;
    const conversionRate =
      totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;

    // Activities breakdown
    const allActivities = leads.flatMap((l) => l.activities);
    const activityCounts = {
      note: allActivities.filter((a) => a.activityType === "note").length,
      email: allActivities.filter((a) => a.activityType === "email").length,
      call: allActivities.filter((a) => a.activityType === "call").length,
      meeting: allActivities.filter((a) => a.activityType === "meeting").length,
      inmail: allActivities.filter((a) => a.activityType === "inmail").length
    };

    const totalActivities = allActivities.length;

    // Score distribution
    const scoreDistribution = {
      a_plus: leads.filter((l) => l.scoreGrade === "A+").length,
      a: leads.filter((l) => l.scoreGrade === "A").length,
      b: leads.filter((l) => l.scoreGrade === "B").length,
      c: leads.filter((l) => l.scoreGrade === "C").length,
      d: leads.filter((l) => l.scoreGrade === "D").length
    };

    // Status breakdown
    const statusBreakdown = {
      new: leads.filter((l) => l.status === "new").length,
      contacted: leads.filter((l) => l.status === "contacted").length,
      qualified: leads.filter((l) => l.status === "qualified").length,
      converted: leads.filter((l) => l.status === "converted").length,
      lost: leads.filter((l) => l.status === "lost").length
    };

    // Top leads by score
    const topLeads = leads
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, 10)
      .map((l) => ({
        id: l.id,
        name: l.title,
        company: l.company,
        score: l.score,
        priority: l.priority
      }));

    // Daily activity trend
    const dailyActivity: any = {};
    for (let i = 0; i < periodDays; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      dailyActivity[dateStr] = 0;
    }

    allActivities.forEach((a) => {
      const dateStr = a.createdAt.toISOString().split("T")[0];
      if (dateStr in dailyActivity) {
        dailyActivity[dateStr]++;
      }
    });

    // Conversion funnel
    const conversionFunnel = {
      new: statusBreakdown.new,
      contacted: statusBreakdown.contacted,
      qualified: statusBreakdown.qualified,
      converted: statusBreakdown.converted,
      conversionRate
    };

    // Average days to convert
    const convertedWithDates = leads.filter(
      (l) => l.status === "converted" && l.createdAt && l.lastContactedAt
    );
    const avgDaysToConvert =
      convertedWithDates.length > 0
        ? convertedWithDates.reduce((sum, l) => {
            const days = Math.floor(
              (l.lastContactedAt!.getTime() - l.createdAt.getTime()) /
                (1000 * 60 * 60 * 24)
            );
            return sum + days;
          }, 0) / convertedWithDates.length
        : 0;

    // Activity frequency
    const activityFrequency =
      totalLeads > 0 ? (totalActivities / totalLeads).toFixed(2) : "0";

    return NextResponse.json({
      period: periodDays,
      kpis: {
        totalLeads,
        hotLeads,
        warmLeads,
        coldLeads,
        convertedLeads,
        conversionRate: conversionRate.toFixed(2),
        avgDaysToConvert: avgDaysToConvert.toFixed(1),
        totalActivities,
        activityFrequency
      },
      activityBreakdown: activityCounts,
      scoreDistribution,
      statusBreakdown,
      conversionFunnel,
      topLeads,
      dailyActivity: Object.entries(dailyActivity)
        .reverse()
        .map(([date, count]) => ({ date, count }))
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
