import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { authorizeAdmin } from "@/lib/admin-helpers";
import { NextRequest, NextResponse } from "next/server";

// POST /api/admin/reports - submit a content report
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { contentType, contentId, reason, description, reportedUserId } = body;

    if (!contentType || !contentId || !reason) {
      return NextResponse.json(
        { error: "contentType, contentId, and reason are required" },
        { status: 400 }
      );
    }

    // Validate content type
    const validContentTypes = ["post", "comment", "message", "job", "profile", "user"];
    if (!validContentTypes.includes(contentType)) {
      return NextResponse.json(
        { error: "Invalid content type" },
        { status: 400 }
      );
    }

    // Create report
    const report = await prisma.report.create({
      data: {
        reporterId: session.user.id,
        reportedUserId: reportedUserId || null,
        contentType,
        contentId,
        reason,
        description,
        status: "PENDING"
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
            email: true
          }
        }
      }
    });

    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error("Error creating report:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/admin/reports - list all reports (admin only)
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    // Check admin access
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json(
        { error: authError.error  },
        { status: authError.status });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const contentType = searchParams.get("contentType");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (contentType) {
      where.contentType = contentType;
    }

    const reports = await prisma.report.findMany({
      where,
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
      },

      orderBy: { createdAt: "desc" },
      take: limit
    });

    const total = await prisma.report.count({ where });

    return NextResponse.json({
      reports,
      total,
      limit,
      offset
    });
  } catch (error) {
    console.error("Error fetching reports:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
