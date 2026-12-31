import { getCuratorProfile } from "@/lib/collection-service";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const result = await getCuratorProfile(userId);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Error fetching curator profile:", error);
    if (error.message === "Curator not found") {
      return NextResponse.json(
        { error: "Curator not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch curator profile" },
      { status: 500 }
    );
  }
}
