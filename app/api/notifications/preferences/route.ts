import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/notifications/preferences - Get user notification preferences
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true
      }
    });

    // Get or create notification preferences
    let prefs = await prisma.notificationPreference.findUnique({
      where: { userId: session.user.id }
    });

    if (!prefs) {
      prefs = await prisma.notificationPreference.create({
        data: {
          userId: session.user.id
        }
      });
    }

    const extras = await prisma.$queryRaw<Array<{ pushNetworkUpdates: boolean; pushLearning: boolean }>>`SELECT "pushNetworkUpdates", "pushLearning" FROM "NotificationPreference" WHERE "userId" = ${session.user.id}::uuid`;
    return NextResponse.json({
      userId: user?.id,
      email: user?.email,
      preferences: { ...prefs, ...extras[0] }
    });
  } catch (error) {
    console.error("Error fetching notification preferences:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// PUT /api/notifications/preferences - Update notification preferences
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const keys = ['emailConnectionRequests','emailNewMessages','emailPostReactions','emailPostComments','emailJobAlerts','emailJobApplications','emailCourseUpdates','emailGroupActivity','emailWeeklyDigest','inAppConnectionRequests','inAppNewMessages','inAppPostReactions','inAppPostComments','inAppJobAlerts','inAppGroupActivity','pushEnabled','pushNewMessages','pushJobAlerts','unsubscribeFromAll'] as const;
    const changes: Record<string, boolean | string> = {};
    for (const key of keys) if (key in body) {
      if (typeof body[key] !== 'boolean') return NextResponse.json({ error: `Invalid ${key}` }, { status: 400 });
      changes[key] = body[key];
    }
    if ('digestFrequency' in body) {
      if (!['daily','weekly','monthly','never'].includes(body.digestFrequency)) return NextResponse.json({ error: 'Invalid digest frequency' }, { status: 400 });
      changes.digestFrequency = body.digestFrequency;
    }

    for (const key of ['pushNetworkUpdates', 'pushLearning']) if (key in body && typeof body[key] !== 'boolean') return NextResponse.json({ error: `Invalid ${key}` }, { status: 400 });

    const prefs = await prisma.notificationPreference.upsert({
      where: { userId: session.user.id },
      update: changes,
      create: {
        userId: session.user.id,
        ...changes
      }
    });

    await prisma.$executeRaw`UPDATE "NotificationPreference" SET "pushNetworkUpdates" = COALESCE(${body.pushNetworkUpdates ?? null}::boolean, "pushNetworkUpdates"), "pushLearning" = COALESCE(${body.pushLearning ?? null}::boolean, "pushLearning") WHERE "userId" = ${session.user.id}::uuid`;
    return NextResponse.json({
      success: true,
      preferences: prefs
    });
  } catch (error) {
    console.error("Error updating notification preferences:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
