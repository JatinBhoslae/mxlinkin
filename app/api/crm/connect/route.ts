import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/crm/connect - Connect CRM
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const { provider, credentials, fieldMappings } = body;

    if (!provider || !credentials) {
      return NextResponse.json(
        { error: "Provider and credentials required" },
        { status: 400 }
      );
    }

    const integration = await prisma.crmIntegration.upsert({
      where: {
        userId_provider: {
          userId: session.user.id,
          provider
        }
      },
      update: {
        credentials,
        fieldMappings: fieldMappings || {},
        isActive: true
      },
      create: {
        userId: session.user.id,
        provider,
        credentials,
        fieldMappings: fieldMappings || {},
        isActive: true
      }
    });

    return NextResponse.json(
      { success: true, integration },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error connecting CRM:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// GET /api/crm/connect - Get CRM configurations
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const integrations = await prisma.crmIntegration.findMany({
      where: { userId: session.user.id },
      select: {
        id: true,
        provider: true,
        isActive: true,
        fieldMappings: true,
        createdAt: true
      }
    });

    return NextResponse.json({ integrations });
  } catch (error) {
    console.error("Error fetching CRM configs:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// DELETE /api/crm/connect - Disconnect CRM
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const provider = searchParams.get("provider");

    if (!provider) {
      return NextResponse.json(
        { error: "Provider required" },
        { status: 400 });
    }

    await prisma.crmIntegration.deleteMany({
      where: {
        userId: session.user.id,
        provider
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error disconnecting CRM:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
