import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import speakeasy from "speakeasy";
import QRCode from "qrcode";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { action } = await request.json();

    if (action === "generate") {
      // Generate new 2FA secret
      const secret = speakeasy.generateSecret({
        name: `MXLinkin (${session.user.email})`,
        issuer: "MXLinkin",
        length: 32
      });

      // Generate QR code
      const qrCode = await QRCode.toDataURL(secret.otpauth_url || "");

      // Generate backup codes
      const backupCodes = Array.from({ length: 10 }, () => {
        return Math.random().toString(36).substring(2, 10).toUpperCase();
      });

      // Store temporarily in session or return for confirmation
      return NextResponse.json({
        secret: secret.base32,
        qrCode,
        backupCodes,
        otpAuthUrl: secret.otpauth_url
      });
    } else if (action === "verify") {
      // Verify TOTP token and enable 2FA
      const { secret, token, backupCodes } = await request.json();

      const isValidToken = speakeasy.totp.verify({
        secret,
        encoding: "base32",
        token,
        window: 2
      });

      if (!isValidToken) {
        return NextResponse.json(
        { error: "Invalid verification code" },
        { status: 400 }
      );
      }

      // Update user with 2FA enabled
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: true,
          twoFactorBackupCodes: backupCodes
        }
      });

      return NextResponse.json({
        success: true,
        message: "2FA has been enabled",
        backupCodes
      });
    } else if (action === "disable") {
      // Disable 2FA
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: false,
          twoFactorBackupCodes: []
        }
      });

      return NextResponse.json({
        success: true,
        message: "2FA has been disabled"
      });
    }

    return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
  } catch (error) {
    console.error("2FA setup error:", error);
    return NextResponse.json(
        { error: "Failed to setup 2FA" },
        { status: 500 }
      );
  }
}
