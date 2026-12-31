import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/team/[teamId]/shared-leads - Get team's shared leads
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const { teamId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    // Verify team access
    const team = await prisma.salesTeam.findFirst({
      where: {
        id: teamId,
        members: {
          some: { userId: session.user.id }
        }
      }
    });

    if (!team) {
      return NextResponse.json(
        { error: "Team not found or unauthorized" },
        { status: 404 }
      );
    }

    const sharedLeads = await prisma.sharedLead.findMany({
      where: { teamId },

      orderBy: { sharedAt: "desc" },
      include: {
        lead: {
          select: {
            id: true,
            userId: true,
            score: true,
            priority: true,
            lastContactedAt: true,
            user: { select: { name: true, image: true } }
          }
        }
      }
    });

    return NextResponse.json({ sharedLeads });
  } catch (error) {
    console.error("Error fetching shared leads:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
