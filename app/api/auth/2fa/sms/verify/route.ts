import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { code } = await request.json();
    if (!code || typeof code !== "string" || code.length < 4) {
      return NextResponse.json(
        { error: "Invalid code" },
        { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json(
        { error: "User not found" },
        { status: 404 });

    if (!user.twoFactorSmsCodeHash || !user.twoFactorSmsCodeExpiresAt) {
      return NextResponse.json(
        { error: "No active SMS code" },
        { status: 400 });
    }

    if (user.twoFactorSmsCodeExpiresAt < new Date()) {
      return NextResponse.json(
        { error: "Code expired" },
        { status: 400 });
    }

    const hash = crypto.createHash("sha256").update(code).digest("hex");
    if (hash !== user.twoFactorSmsCodeHash) {
      return NextResponse.json(
        { error: "Invalid code" },
        { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        phoneVerified: true,
        twoFactorEnabled: true,
        twoFactorSmsCodeHash: null,
        twoFactorSmsCodeExpiresAt: null
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("SMS 2FA verify error:", error);
    return NextResponse.json(
        { error: "Failed to verify code" },
        { status: 500 });
  }
}
