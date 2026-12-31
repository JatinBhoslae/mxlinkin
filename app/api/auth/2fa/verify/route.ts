import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import speakeasy from "speakeasy";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { token, useBackupCode } = await request.json();

    const user = await prisma.user.findUnique({
      where: { id: session.user.id }
    });

    if (!user?.twoFactorEnabled || !user.twoFactorSecret) {
      return NextResponse.json(
        { error: "2FA is not enabled" },
        { status: 400 }
      );
    }

    let isValid = false;

    if (useBackupCode) {
      // Check if token is a valid backup code
      const backupCodes = user.twoFactorBackupCodes || [];
      const codeIndex = backupCodes.indexOf(token.toUpperCase());
      
      if (codeIndex !== -1) {
        isValid = true;
        // Remove used backup code
        backupCodes.splice(codeIndex, 1);
        await prisma.user.update({
          where: { id: session.user.id },
          data: { twoFactorBackupCodes: backupCodes }
        });
      }
    } else {
      // Verify TOTP token
      isValid = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: "base32",
        token,
        window: 2
      });
    }

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid verification code" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "2FA verification successful"
    });
  } catch (error) {
    console.error("2FA verification error:", error);
    return NextResponse.json(
        { error: "Failed to verify 2FA" },
        { status: 500 }
    );
  }
}
