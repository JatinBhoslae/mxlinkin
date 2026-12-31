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

    // Get all team members' conversion stats
    let teamMembers: any[] = [];

    if (teamId) {
      // Verify team access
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

      // Get team members
      const members = await prisma.teamMember.findMany({
        where: { teamId },
        include: {
          user: {
          }
        }
      });

      // Calculate stats for each member
      for (const member of members) {
        const leads = await prisma.lead.findMany({
          where: { savedById: member.userId }
        });

        const converted = leads.filter((l) => l.status === "converted").length;
        const conversionRate = leads.length > 0 ? (converted / leads.length) * 100 : 0;
        const avgScore =
          leads.length > 0
            ? leads.reduce((sum, l) => sum + (l.score || 0), 0) / leads.length
            : 0;

        teamMembers.push({
          userId: member.userId,
          name: member.user.name,
          email: member.user.email,
          image: member.user.image,
          role: member.role,
          stats: {
            totalLeads: leads.length,
            convertedLeads: converted,
            conversionRate: conversionRate.toFixed(2),
            avgScore: avgScore.toFixed(1)
          }
        });
      }

      // Sort by conversion rate
      teamMembers.sort(
        (a, b) =>
          parseFloat(b.stats.conversionRate) -
          parseFloat(a.stats.conversionRate)
      );
    }

    return NextResponse.json({ teamMembers });
  } catch (error) {
    console.error("Error fetching team performance:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
