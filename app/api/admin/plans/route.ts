import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-helpers";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/plans - list all pricing plans
export async function GET() {
  try {
    const session = await auth();
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status });
    }
    const plans = await prisma.pricingPlan.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ plans });
  } catch (error) {
    console.error("Error fetching pricing plans:", error);
    return NextResponse.json({ error: "Failed to fetch pricing plans" }, { status: 500 });
  }
}

// POST /api/admin/plans - create a pricing plan
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status });
    }
    const body = await req.json();
    const tierKey = String(body.tierKey || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const price = Number(body.price);
    if (!/^[A-Z0-9_]{2,40}$/.test(tierKey)) {
      return NextResponse.json(
        { error: "tierKey must be uppercase letters, digits and underscores (2-40 chars)" },
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "price must be a non-negative number" }, { status: 400 });
    }
    const exists = await prisma.pricingPlan.findUnique({ where: { tierKey } });
    if (exists) {
      return NextResponse.json({ error: "A plan with this tierKey already exists" }, { status: 409 });
    }
    const features = Array.isArray(body.features)
      ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
      : [];
    const plan = await prisma.pricingPlan.create({
      data: {
        tierKey,
        name,
        price,
        interval: String(body.interval || "month"),
        description: String(body.description || ""),
        features,
        popular: Boolean(body.popular),
        sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
        active: body.active === undefined ? true : Boolean(body.active),
      },
    });
    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    console.error("Error creating pricing plan:", error);
    return NextResponse.json({ error: "Failed to create pricing plan" }, { status: 500 });
  }
}
