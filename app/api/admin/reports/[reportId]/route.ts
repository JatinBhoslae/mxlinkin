import { isAdminSession } from '@/lib/admin-helpers'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/reports/[reportId] - get report details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ reportId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }
    if (!isAdminSession(session)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { reportId } = await params;

    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        reportedUser: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            status: true,
            suspendedUntil: true,
            suspensionReason: true
          }
        },
        resolvedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        moderationLogs: {
          include: {
            moderator: {
              select: {
                id: true,
                name: true
              }
            }
          },
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!report) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 });
    }

    return NextResponse.json(report);
  } catch (error) {
    console.error("Error fetching report:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PATCH /api/admin/reports/[reportId] - update report status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ reportId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }
    if (!isAdminSession(session)) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { reportId } = await params;
    const body = await req.json();
    const { status } = body;

    if (!status) {
      return NextResponse.json(
        { error: "status is required" },
        { status: 400 }
      );
    }

    // Validate status
    const validStatuses = ["PENDING", "REVIEWING", "RESOLVED", "DISMISSED"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 });
    }

    const report = await prisma.report.findUnique({
      where: { id: reportId }
    });

    if (!report) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 });
    }

    // Update report
    const updatedReport = await prisma.report.update({
      where: { id: reportId },

      data: {
        status,
        resolvedBy:
          status === "RESOLVED" || status === "DISMISSED"
            ? { connect: { id: session.user.id } }
            : undefined,
        resolvedAt:
          status === "RESOLVED" || status === "DISMISSED"
            ? new Date()
            : undefined
      },
      include: {
        reporter: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        reportedUser: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true
          }
        },
        resolvedBy: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return NextResponse.json(updatedReport);
  } catch (error) {
    console.error("Error updating report:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
