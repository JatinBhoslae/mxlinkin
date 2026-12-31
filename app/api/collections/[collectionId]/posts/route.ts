import { auth } from "@/lib/api-auth";
import {
  addPostToCollection,
  removePostFromCollection,
} from "@/lib/collection-service";
import { NextResponse } from "next/server";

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
    const body = await req.json();
    const { postId } = body;

    if (!postId) {
      return NextResponse.json(
        { error: "Post ID is required" },
        { status: 400 }
      );
    }

    const collectionPost = await addPostToCollection(
      collectionId,
      postId,
      session.user.id
    );

    return NextResponse.json(
      { success: true, data: collectionPost },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error adding post to collection:", error);
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (
      error.message.includes("not found") ||
      error.message.includes("already in collection")
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to add post to collection" },
      { status: 500 }
    );
  }
}
