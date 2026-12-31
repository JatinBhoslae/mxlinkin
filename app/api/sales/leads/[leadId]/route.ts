import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/leads/[leadId] - Get lead details
export async function GET(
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

    const lead = await prisma.lead.findFirst({
      where: {
        id: leadId,
        savedById: session.user.id
      },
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
                bio: true,
                location: true,
                skills: {
                  select: { name: true }
                },
                experiences: {
                  select: {
                    title: true,
                    company: true,
                    location: true,
                    startDate: true,
                    endDate: true,
                    isCurrent: true,
                    description: true
                  },
                  orderBy: { startDate: "desc" }
                },
                educations: {
                  select: {
                    school: true,
                    degree: true,
                    fieldOfStudy: true,
                    startDate: true,
                    endDate: true
                  },
                  orderBy: { endDate: "desc" }
                }
              }
            },
            _count: {
              select: {
                connections: true,
                posts: true
              }
            }
          }
        },
        activities: {
          orderBy: { createdAt: "desc" },
          include: {
            performedBy: {
              select: {
                name: true,
                image: true
              }
            }
          }
        },
        leadLists: {
          include: {
            leadList: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (!lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 });
    }

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Error fetching lead:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PATCH /api/sales/leads/[leadId] - Update lead
export async function PATCH(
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
    const { notes, status, tags } = body;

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

    const updateData: any = {};
    if (notes !== undefined) updateData.notes = notes;
    if (status !== undefined) updateData.status = status;
    if (tags !== undefined) updateData.tags = tags;

    const updated = await prisma.lead.update({
      where: { id: leadId },

      data: updateData
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating lead:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/sales/leads/[leadId] - Delete lead
export async function DELETE(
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

    await prisma.lead.delete({
      where: { id: leadId }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting lead:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
