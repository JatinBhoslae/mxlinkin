import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/team/[teamId]/members - Invite member to team
export async function POST(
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

    const body = await req.json();
    const { email, role } = body;

    if (!email) {
      return NextResponse.json(
        { error: "Email required" },
        { status: 400 });
    }

    // Find target user
    const targetUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 });
    }

    // Check if requester is team owner
    const team = await prisma.salesTeam.findFirst({
      where: {
        id: teamId,
        ownerId: session.user.id
      }
    });

    if (!team) {
      return NextResponse.json(
        { error: "Team not found or unauthorized" },
        { status: 404 }
      );
    }

    // Add member
    const member = await prisma.teamMember.upsert({
      where: {
        teamId_userId: {
          teamId,
          userId: targetUser.id
        }
      },
      update: {
        role: role || "member"
      },
      create: {
        teamId,
        userId: targetUser.id,
        role: role || "member"
      },
      include: {
        user: {
        }
      }
    });

    return NextResponse.json(member, { status: 201 });
  } catch (error) {
    console.error("Error adding team member:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
