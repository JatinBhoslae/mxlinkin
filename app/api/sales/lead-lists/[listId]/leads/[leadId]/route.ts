import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// DELETE /api/sales/lead-lists/[listId]/leads/[leadId] - remove lead from list
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ listId: string; leadId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { listId, leadId } = await params;

    // Check ownership
    const leadList = await prisma.leadList.findUnique({
      where: { id: listId },
      select: { ownerId: true }
    });

    if (!leadList) {
      return NextResponse.json(
        { error: "Lead list not found" },
        { status: 404 }
      );
    }

    if (leadList.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    // Remove the lead from the list
    await prisma.leadListItem.delete({
      where: {
        leadListId_leadId: {
          leadListId: listId,
          leadId
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing lead from list:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
