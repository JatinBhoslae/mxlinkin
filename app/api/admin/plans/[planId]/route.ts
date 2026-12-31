import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-helpers";
import { NextRequest, NextResponse } from "next/server";

// PATCH /api/admin/plans/[planId] - update a pricing plan
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string }> }
) {
  let planId = "";
  try {
    const session = await auth();
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status });
    }
    const resolved = await params;
    planId = resolved.planId;
    const body = await req.json();

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return NextResponse.json({ error: "name cannot be empty" }, { status: 400 });
      data.name = name;
    }
    if (body.tierKey !== undefined) {
      const tierKey = String(body.tierKey).trim().toUpperCase();
      if (!/^[A-Z0-9_]{2,40}$/.test(tierKey)) {
        return NextResponse.json(
          { error: "tierKey must be uppercase letters, digits and underscores (2-40 chars)" },
          { status: 400 }
        );
      }
      data.tierKey = tierKey;
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json({ error: "price must be a non-negative number" }, { status: 400 });
      }
      data.price = price;
    }
    if (body.interval !== undefined) data.interval = String(body.interval);
    if (body.description !== undefined) data.description = String(body.description);
    if (body.features !== undefined) {
      data.features = Array.isArray(body.features)
        ? body.features.map((f: unknown) => String(f).trim()).filter(Boolean)
        : [];
    }
    if (body.popular !== undefined) data.popular = Boolean(body.popular);
    if (body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))) {
      data.sortOrder = Number(body.sortOrder);
    }
    if (body.active !== undefined) data.active = Boolean(body.active);

    if (body.tierKey !== undefined) {
      const clash = await prisma.pricingPlan.findFirst({
        where: { tierKey: data.tierKey as string, NOT: { id: planId } },
      });
      if (clash) {
        return NextResponse.json({ error: "Another plan already uses this tierKey" }, { status: 409 });
      }
    }

    const plan = await prisma.pricingPlan.update({
      where: { id: planId },
      data,
    });
    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Error updating pricing plan:", error);
    if (planId) {
      try {
        await prisma.pricingPlan.findUniqueOrThrow({ where: { id: planId } });
      } catch {
        return NextResponse.json({ error: "Plan not found" }, { status: 404 });
      }
    }
    return NextResponse.json({ error: "Failed to update pricing plan" }, { status: 500 });
  }
}

// DELETE /api/admin/plans/[planId] - delete a pricing plan
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string }> }
) {
  let planId = "";
  try {
    const session = await auth();
    const authError = authorizeAdmin(session);
    if (authError) {
      return NextResponse.json({ error: authError.error }, { status: authError.status });
    }
    const resolved = await params;
    planId = resolved.planId;
    await prisma.pricingPlan.delete({ where: { id: planId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting pricing plan:", error);
    if (planId) {
      try {
        await prisma.pricingPlan.findUniqueOrThrow({ where: { id: planId } });
      } catch {
        return NextResponse.json({ error: "Plan not found" }, { status: 404 });
      }
    }
    return NextResponse.json({ error: "Failed to delete pricing plan" }, { status: 500 });
  }
}
