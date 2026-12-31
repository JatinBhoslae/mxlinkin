import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/analytics/profile-view - log a profile view
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const body = await req.json();
    const { profileId, source } = body;

    if (!profileId) {
      return NextResponse.json(
        { error: "profileId is required" },
        { status: 400 }
      );
    }

    // Check if profile exists
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true, userId: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 });
    }

    // Don't log if viewing own profile
    if (session?.user?.id === profile.userId) {
      return NextResponse.json({ message: "Own profile view not logged" });
    }

    // QA: store anonymous views when the viewer disables profile-view visibility.
    const preference = session?.user?.id ? await prisma.privacySettings.findUnique({where:{userId:session.user.id},select:{showProfileViewers:true}}) : null
    // Create profile view record
    const profileView = await prisma.profileView.create({
      data: {
        profileId,
        viewerId: preference?.showProfileViewers === false ? null : session?.user?.id || null,
        source: source || "direct"
      }
    });

    return NextResponse.json(profileView, { status: 201 });
  } catch (error) {
    console.error("Error logging profile view:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
