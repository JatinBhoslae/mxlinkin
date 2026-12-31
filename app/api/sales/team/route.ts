import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/team - Create a sales team
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { name, description } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Team name required" },
        { status: 400 });
    }

    const team = await prisma.salesTeam.create({
      data: {
        name,
        description: description || null,
        ownerId: session.user.id,
        members: {
          create: {
            userId: session.user.id,
            role: "owner"
          }
        }
      },
      include: {
        members: {
          include: {
            user: {
              select: { name: true, email: true, image: true }
            }
          }
        }
      }
    });

    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    console.error("Error creating team:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/sales/team - Get user's teams
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const teams = await prisma.salesTeam.findMany({
      where: {
        OR: [
          { ownerId: session.user.id },
          {
            members: {
              some: { userId: session.user.id }
            }
          }
        ]
      },
      include: {
        members: {
          include: {
            user: {
              select: { name: true, email: true, image: true }
            }
          }
        },
        _count: {
          select: {
            sharedLeads: true
          }
        }
      }
    });

    return NextResponse.json({ teams });
  } catch (error) {
    console.error("Error fetching teams:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
