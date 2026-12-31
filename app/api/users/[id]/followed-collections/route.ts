import { getUserFollowedCollections } from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const limit = Math.min(parseInt(new URL(req.url).searchParams.get("limit") || "20"), 100);
    const page = Math.max(parseInt(new URL(req.url).searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;

    const result = await getUserFollowedCollections(id, limit, offset);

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
    console.error("Error fetching user followed collections:", error);
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    );
  }
}
