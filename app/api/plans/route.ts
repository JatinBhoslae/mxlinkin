import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/plans - public pricing plans for the pricing table
export async function GET() {
  try {
    const plans = await prisma.pricingPlan.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        tierKey: true,
        name: true,
        price: true,
        interval: true,
        description: true,
        features: true,
        popular: true,
        sortOrder: true,
      },
    });
    return NextResponse.json({ plans });
  } catch (error) {
    console.error("Error fetching public plans:", error);
    return NextResponse.json({ plans: [] }, { status: 200 });
  }
}
