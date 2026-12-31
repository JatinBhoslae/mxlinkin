import { auth } from "@/lib/api-auth";
import {
  followCollection,
  unfollowCollection,
  getCollectionFollowers,
} from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const { collectionId } = await params;
    const limit = Math.min(parseInt(new URL(req.url).searchParams.get("limit") || "20"), 100);
    const page = Math.max(parseInt(new URL(req.url).searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;

    const result = await getCollectionFollowers(collectionId, limit, offset);

    return NextResponse.json({
      success: true,
      data: result.followers,
      pagination: {
        page,
        limit,
        total: result.total,
        pages: Math.ceil(result.total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching collection followers:", error);
    return NextResponse.json(
      { error: "Failed to fetch followers" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collectionId } = await params;
    const follower = await followCollection(collectionId, session.user.id);

    return NextResponse.json({ success: true, data: follower }, { status: 201 });
  } catch (error: any) {
    console.error("Error following collection:", error);
    if (error.message.includes("Already following") || error.message.includes("Collection not found")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to follow collection" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collectionId } = await params;
    await unfollowCollection(collectionId, session.user.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error unfollowing collection:", error);
    return NextResponse.json(
      { error: "Failed to unfollow collection" },
      { status: 500 }
    );
  }
}
