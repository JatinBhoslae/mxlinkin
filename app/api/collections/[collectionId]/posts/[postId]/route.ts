import { auth } from "@/lib/api-auth";
import { removePostFromCollection } from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ collectionId: string; postId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collectionId, postId } = await params;

    await removePostFromCollection(collectionId, postId, session.user.id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error removing post from collection:", error);
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: "Failed to remove post from collection" },
      { status: 500 }
    );
  }
}
