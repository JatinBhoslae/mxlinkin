import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/companies/[id]/follow - Follow a company
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { id } = await params;

    // Check if company exists
    const company = await prisma.company.findUnique({
      where: { id }
    });

    if (!company) {
      return NextResponse.json(
        { error: "Company not found" },
        { status: 404 }
      );
    }

    // Check if already following
    const existingFollow = await prisma.companyFollower.findUnique({
      where: {
        companyId_userId: {
          companyId: id,
          userId: session.user.id
        }
      }
    });

    if (existingFollow) {
      return NextResponse.json(
        { error: "Already following this company" },
        { status: 400 }
      );
    }

    // Create follow
    await prisma.companyFollower.create({
      data: {
        companyId: id,
        userId: session.user.id
      }
    });

    return NextResponse.json({ message: "Successfully followed company" });
  } catch (error) {
    console.error("Error following company:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/companies/[id]/follow - Unfollow a company
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { id } = await params;

    await prisma.companyFollower.deleteMany({
      where: {
        companyId: id,
        userId: session.user.id
      }
    });

    return NextResponse.json({ message: "Successfully unfollowed company" });
  } catch (error) {
    console.error("Error unfollowing company:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
