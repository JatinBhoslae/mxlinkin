import { searchCollections, getCollectionsByTopic } from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const query = url.searchParams.get("q") || "";
    const topicParam = url.searchParams.get("topic");
    const topic = topicParam ?? undefined;
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const page = Math.max(parseInt(url.searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;

    if (!query && !topic) {
      return NextResponse.json(
        { error: "Query or topic parameter required" },
        { status: 400 }
      );
    }

    let result;
    if (topic) {
      result = await getCollectionsByTopic(topic, limit, offset);
    } else {
      result = await searchCollections(query, topic, limit, offset);
    }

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
    console.error("Error searching collections:", error);
    return NextResponse.json(
      { error: "Failed to search collections" },
      { status: 500 }
    );
  }
}
