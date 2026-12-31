import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/lead-lists/[listId]/leads - add leads to list
export async function POST(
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
    const leadList = await prisma.leadList.findUnique({
      where: { id: listId },
      select: { ownerId: true, isShared: true }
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

    const body = await req.json();
    const { leadIds } = body;

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json(
        { error: "leadIds array is required" },
        { status: 400 }
      );
    }

    // Create lead list items (will skip duplicates due to unique constraint)
    const results = await Promise.allSettled(
      leadIds.map((leadId: string) =>
        prisma.leadListItem.create({
          data: {
            leadListId: listId,
            leadId
          }
        })
      )
    );

    const added = results.filter((r) => r.status === "fulfilled").length;
    const skipped = results.filter((r) => r.status === "rejected").length;

    return NextResponse.json({
      success: true,
      added,
      skipped,
      total: leadIds.length
    });
  } catch (error) {
    console.error("Error adding leads to list:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
