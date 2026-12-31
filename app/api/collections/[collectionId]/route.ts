import { auth } from "@/lib/api-auth";
import {
  getCollection,
  updateCollection,
  deleteCollection,
} from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const session = await auth();
    const { collectionId } = await params;
    const limit = Math.min(parseInt(new URL(req.url).searchParams.get("limit") || "20"), 100);
    const page = Math.max(parseInt(new URL(req.url).searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;

    const result = await getCollection(
      collectionId,
      limit,
      offset,
      session?.user?.id
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Error fetching collection:", error);
    if (error.message === "Collection not found") {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to fetch collection" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collectionId } = await params;
    const body = await req.json();
    const { title, description, imageUrl, topic, visibility } = body;

    const updated = await updateCollection(collectionId, session.user.id, {
      title,
      description,
      imageUrl,
      topic,
      visibility,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error("Error updating collection:", error);
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Failed to update collection" },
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
    await deleteCollection(collectionId, session.user.id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting collection:", error);
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Failed to delete collection" },
      { status: 500 }
    );
  }
}
