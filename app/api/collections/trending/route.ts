import { getTrendingCollections, getTrendingTopics } from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const page = Math.max(parseInt(url.searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;
    const type = url.searchParams.get("type") || "collections"; // collections or topics

    if (type === "topics") {
      const topics = await getTrendingTopics(limit);
      return NextResponse.json({
        success: true,
        data: topics,
      });
    }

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
  } catch (error) {
    console.error("Error fetching trending collections:", error);
    return NextResponse.json(
      { error: "Failed to fetch trending collections" },
      { status: 500 }
    );
  }
}
