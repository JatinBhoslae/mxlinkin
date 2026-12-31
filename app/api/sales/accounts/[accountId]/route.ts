import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/sales/accounts/[accountId] - get account map details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { accountId } = await params;

    const accountMap = await prisma.accountMap.findUnique({
      where: { id: accountId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    });

    if (!accountMap) {
      return NextResponse.json(
        { error: "Account map not found" },
        { status: 404 }
      );
    }

    if (accountMap.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    return NextResponse.json(accountMap);
  } catch (error) {
    console.error("Error fetching account map:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PATCH /api/sales/accounts/[accountId] - update account map
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { accountId } = await params;

    // Check ownership
    const existingAccount = await prisma.accountMap.findUnique({
      where: { id: accountId },
      select: { ownerId: true }
    });

    if (!existingAccount) {
      return NextResponse.json(
        { error: "Account map not found" },
        { status: 404 }
      );
    }

    if (existingAccount.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    const body = await req.json();
    const { companyName, keyContacts, notes } = body;

    const updatedAccount = await prisma.accountMap.update({
      where: { id: accountId },

      data: {
        ...(companyName !== undefined && { companyName }),
        ...(notes !== undefined && { notes })
      }
    });

    return NextResponse.json(updatedAccount);
  } catch (error) {
    console.error("Error updating account map:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/sales/accounts/[accountId] - delete account map
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { accountId } = await params;

    // Check ownership
    const existingAccount = await prisma.accountMap.findUnique({
      where: { id: accountId },
      select: { ownerId: true }
    });

    if (!existingAccount) {
      return NextResponse.json(
        { error: "Account map not found" },
        { status: 404 }
      );
    }

    if (existingAccount.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
    }

    await prisma.accountMap.delete({
      where: { id: accountId }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting account map:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
