import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { AppealStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

// POST /api/appeals - submit a new user appeal
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { contentType, contentId, reason, description } = body;

    if (!contentType || !reason || !description) {
      return NextResponse.json(
        { error: "contentType, reason, and description are required" },
        { status: 400 }
      );
    }

    const existingAppeal = await prisma.appeal.findFirst({
      where: {
        userId: session.user.id,
        contentType,
        contentId: contentId || null,
        status: AppealStatus.PENDING
      },
      select: { id: true }
    });

    if (existingAppeal) {
      return NextResponse.json(
        { error: "A pending appeal already exists for this content" },
        { status: 409 }
      );
    }

    const appeal = await prisma.appeal.create({
      data: {
        userId: session.user.id,
        contentType,
        contentId: contentId || null,
        reason,
        description,
        status: AppealStatus.PENDING
      },
      include: {
        reviewedBy: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    return NextResponse.json({ appeal }, { status: 201 });
  } catch (error) {
    console.error("Error creating appeal:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/appeals - get current user's appeals
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const where: {
      userId: string;
      status?: AppealStatus;
    } = {
      userId: session.user.id
    };

    if (status && Object.values(AppealStatus).includes(status as AppealStatus)) {
      where.status = status as AppealStatus;
    }

    const appeals = await prisma.appeal.findMany({
      where,
      include: {
        reviewedBy: {
          select: { id: true, name: true, email: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ appeals });
  } catch (error) {
    console.error("Error fetching appeals:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
