import { auth } from "@/lib/api-auth";
import { getTrendingCollections, getRecommendedCollections, createCollection } from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const session = await auth();
    const url = new URL(req.url);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const page = Math.max(parseInt(url.searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;

    if (url.searchParams.get("type") === "recommended" && session?.user?.id) {
      const collections = await getRecommendedCollections(session.user.id, limit, offset);
      return NextResponse.json({
        success: true,
        data: collections,
        pagination: {
          page,
          limit,
          total: collections.length,
          pages: Math.ceil(collections.length / limit),
        },
      });
    } else {
      const result = await getTrendingCollections(limit, offset);
      return NextResponse.json({
        success: true,
        data: result.collections,
        pagination: {
          page,
          limit,
          total: result.total,
          pages: Math.ceil(result.total / limit),
        },
      });
    }
  } catch (error) {
    console.error("Error fetching collections:", error);
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { title, description, imageUrl, topic, visibility } = body;

    if (!title || !topic) {
      return NextResponse.json(
        { error: "Title and topic are required" },
        { status: 400 }
      );
    }

    const collection = await createCollection({
      userId: session.user.id,
      title,
      description,
      imageUrl,
      topic,
      visibility,
    });

    return NextResponse.json({ success: true, data: collection }, { status: 201 });
  } catch (error) {
    console.error("Error creating collection:", error);
    return NextResponse.json(
      { error: "Failed to create collection" },
      { status: 500 }
    );
  }
}
