import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/sales/accounts - create account map
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { companyName, keyContacts, notes } = body;

    if (!companyName) {
      return NextResponse.json(
        { error: "companyName is required" },
        { status: 400 }
      );
    }

    const accountMap = await prisma.accountMap.create({
      data: {
        ownerId: session.user.id,
        companyName,
        keyContacts: keyContacts || [],
        notes
      }
    });

    return NextResponse.json(accountMap, { status: 201 });
  } catch (error) {
    console.error("Error creating account map:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/sales/accounts - get user's account maps
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const accountMaps = await prisma.accountMap.findMany({
      where: {
        ownerId: session.user.id
      },

      orderBy: { updatedAt: "desc" }
    });

    return NextResponse.json(accountMaps);
  } catch (error) {
    console.error("Error fetching account maps:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
