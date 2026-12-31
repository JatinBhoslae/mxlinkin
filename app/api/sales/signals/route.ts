import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/signals - Get all buying signals
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const signalType = searchParams.get("type"); // e.g., "job_change", "company_growth"
    const teamId = searchParams.get("teamId");

    let whereClause: any = {};

    if (teamId) {
      // Team signal access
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
      // Personal signals
      whereClause = {
        savedById: session.user.id
      };
    }

    // Fetch leads with buying signals
    const leads = await prisma.lead.findMany({
      where: {
        ...whereClause,
        buyingSignals: {
          not: null
        }
      },

      orderBy: { lastScoredAt: "desc" },
      include: {
        user: {
          select: { name: true, image: true }
        }
      }
    });

    // Parse and filter buying signals
    const signals = leads
      .flatMap((lead) => {
        if (!lead.buyingSignals || typeof lead.buyingSignals !== "object")
          return [];

        const signals = Array.isArray(lead.buyingSignals)
          ? lead.buyingSignals
          : Object.values(lead.buyingSignals);

        return signals
          .filter((sig: any) => {
            if (signalType && sig.type !== signalType) return false;
            return true;
          })
          .map((sig: any) => ({
            id: `${lead.id}-${sig.type}`,
            leadId: lead.id,
            leadTitle: lead.title,
            leadCompany: lead.company,
            leaderImage: lead.user.image,
            type: sig.type,
            strength: sig.strength || "moderate", // strong, moderate, weak
            description: sig.description || `${sig.type} detected`,
            detectedAt: lead.lastScoredAt
          }));
      })
      .sort(
        (a, b) =>
          new Date(b.detectedAt || 0).getTime() -
          new Date(a.detectedAt || 0).getTime()
      );

    return NextResponse.json({ signals });
  } catch (error) {
    console.error("Error fetching buying signals:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
