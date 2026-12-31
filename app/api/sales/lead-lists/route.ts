import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/lead-lists - create a new lead list
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { name, description, isShared, filters } = body;

    if (!name) {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 });
    }

    const leadList = await prisma.leadList.create({
      data: {
        ownerId: session.user.id,
        name,
        description,
        isShared: isShared || false,
        filters: filters || null
      }
    });

    return NextResponse.json(leadList, { status: 201 });
  } catch (error) {
    console.error("Error creating lead list:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/sales/lead-lists - get user's lead lists
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const leadLists = await prisma.leadList.findMany({
      where: {
        ownerId: session.user.id
      },
      include: {
        leads: {
          select: {
            id: true,
            lead: {
              select: {
                id: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    image: true
                  }
                }
              }
            }
          }
        },
        _count: {
          select: {
            leads: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(
      leadLists.map((list) => ({
        id: list.id,
        name: list.name,
        description: list.description,
        isShared: list.isShared,
        filters: list.filters,
        leadCount: list._count.leads,
        createdAt: list.createdAt,
        updatedAt: list.updatedAt
      }))
    );
  } catch (error) {
    console.error("Error fetching lead lists:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
