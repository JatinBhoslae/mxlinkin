import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import twilio from "twilio";

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM_PHONE = process.env.TWILIO_FROM_PHONE;

function isValidPhone(phone: string): boolean {
  return /^\+?[1-9]\d{7,14}$/.test(phone);
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { phoneNumber } = await request.json();
    if (!phoneNumber || typeof phoneNumber !== "string" || !isValidPhone(phoneNumber)) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 });
    }

    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_PHONE) {
      return NextResponse.json(
        { error: "SMS sending not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_PHONE." },
        { status: 500 }
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const hash = crypto.createHash("sha256").update(code).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Send SMS
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    await client.messages.create({
      body: `Your security code is ${code}`,
      to: phoneNumber,
      from: TWILIO_FROM_PHONE
    });

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        phoneNumber,
        twoFactorSmsEnabled: false,
        twoFactorSmsCodeHash: hash,
        twoFactorSmsCodeExpiresAt: expiresAt
      }
    });

    return NextResponse.json({ success: true, expiresAt });
  } catch (error: any) {
    console.error("SMS 2FA request error:", error);
    return NextResponse.json(
        { error: "Failed to send code" },
        { status: 500 });
  }
}
