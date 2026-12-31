import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { authorizeAdmin } from "@/lib/admin-helpers";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/users - List users with filtering and pagination
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    // Check admin access
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json(
        { error: authError.error   },
        { status: authError.status }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");
    const status = searchParams.get("status");

    const where: any = {};
    if (status && status !== 'all') {
      where.status = status;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          status: true,
          premiumTier: true,
          premiumExpiresAt: true,
          createdAt: true,
          suspendedUntil: true,
          suspensionReason: true,
          _count: {
            select: {
              posts: true,
              connections: true,
              jobApplications: true
            }
          }
        },
        orderBy: { createdAt: "desc" },
        take: limit
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({
      users,
      total,
      limit,
      offset
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
    );
  }
}
