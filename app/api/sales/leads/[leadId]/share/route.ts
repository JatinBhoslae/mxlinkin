import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/leads/[leadId]/share - Share lead with team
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
    const { teamId } = body;

    if (!teamId) {
      return NextResponse.json(
        { error: "Team ID required" },
        { status: 400 });
    }

    // Verify lead ownership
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

    // Share lead with team
    const shared = await prisma.sharedLead.upsert({
      where: {
        leadId_teamId: {
          leadId,
          teamId
        }
      },
      update: {
        sharedAt: new Date()
      },
      create: {
        leadId,
        teamId,
        sharedAt: new Date()
      },

      include: {
        lead: {
          select: {
            id: true,
            score: true,
            priority: true,
            user: { select: { name: true } }
          }
        },
        team: {
          select: { id: true, name: true }
        }
      }
    });

    return NextResponse.json(shared, { status: 201 });
  } catch (error) {
    console.error("Error sharing lead:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
