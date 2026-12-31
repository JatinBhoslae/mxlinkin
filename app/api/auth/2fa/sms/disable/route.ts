import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        twoFactorSmsEnabled: false,
        twoFactorSmsCodeExpiresAt: null
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("SMS 2FA disable error:", error);
    return NextResponse.json(
        { error: "Failed to disable SMS 2FA" },
        { status: 500 });
  }
}
