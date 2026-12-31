import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/lead-lists/[listId] - get lead list details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ listId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { listId } = await params;

    const leadList = await prisma.leadList.findUnique({
      where: { id: listId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        leads: {
          include: {
            lead: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true,
                    profile: {
                      select: {
                        headline: true,
                        location: true
                      }
                    }
                  }
                }
              }
            }
          },
          orderBy: { addedAt: "desc" }
        }
      }
    });

    if (!leadList) {
      return NextResponse.json(
        { error: "Lead list not found" },
        { status: 404 }
      );
    }

    // Check ownership or shared access
    if (leadList.ownerId !== session.user.id && !leadList.isShared) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    return NextResponse.json({
      id: leadList.id,
      name: leadList.name,
      description: leadList.description,
      isShared: leadList.isShared,
      filters: leadList.filters,
      owner: leadList.owner,
      leads: leadList.leads.map((item) => ({
        id: item.lead.id,
        userId: item.lead.userId,
        title: item.lead.title,
        company: item.lead.company,
        location: item.lead.location,
        status: item.lead.status,
        tags: item.lead.tags,
        notes: item.lead.notes,
        lastContactedAt: item.lead.lastContactedAt,
        user: item.lead.user,
        addedAt: item.addedAt
      })),
      createdAt: leadList.createdAt,
      updatedAt: leadList.updatedAt
    });
  } catch (error) {
    console.error("Error fetching lead list:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PATCH /api/sales/lead-lists/[listId] - update lead list
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ listId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { listId } = await params;

    // Check ownership
    const existingList = await prisma.leadList.findUnique({
      where: { id: listId },
      select: { ownerId: true }
    });

    if (!existingList) {
      return NextResponse.json(
        { error: "Lead list not found" },
        { status: 404 }
      );
    }

    if (existingList.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    const body = await req.json();
    const { name, description, isShared, filters } = body;

    const updatedList = await prisma.leadList.update({
      where: { id: listId },

      data: {
        ...(name !== undefined && { name }),
        ...(isShared !== undefined && { isShared }),
        ...(filters !== undefined && { filters })
      }
    });

    return NextResponse.json(updatedList);
  } catch (error) {
    console.error("Error updating lead list:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/sales/lead-lists/[listId] - delete lead list
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ listId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { listId } = await params;

    // Check ownership
    const existingList = await prisma.leadList.findUnique({
      where: { id: listId },
      select: { ownerId: true }
    });

    if (!existingList) {
      return NextResponse.json(
        { error: "Lead list not found" },
        { status: 404 }
      );
    }

    if (existingList.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    await prisma.leadList.delete({
      where: { id: listId }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting lead list:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
