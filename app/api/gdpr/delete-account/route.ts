import { auth } from "@/lib/api-auth";
import { NextRequest, NextResponse } from "next/server";
import { requestAccountDeletion, cancelAccountDeletion } from "@/lib/compliance";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await request.json();
    const { confirmation, scheduleDays } = body;

    if (confirmation !== "DELETE_MY_ACCOUNT") {
      return NextResponse.json(
        { error: "Invalid confirmation token" },
        { status: 400 }
      );
    }

    const result = await requestAccountDeletion(
      session.user.id,
      scheduleDays || 30
    );

    return NextResponse.json({
      success: true,
      message: `Account deletion scheduled for ${result.scheduledFor.toLocaleDateString()}. You have ${scheduleDays || 30} days to cancel this request.`,
      scheduledFor: result.scheduledFor
    });
  } catch (error) {
    console.error("Account deletion request error:", error);
    return NextResponse.json(
        { error: "Failed to schedule deletion" },
        { status: 500 }
      );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    await cancelAccountDeletion(session.user.id);

    return NextResponse.json({
      success: true,
      message: "Account deletion request cancelled successfully"
    });
  } catch (error) {
    console.error("Cancel deletion error:", error);
    return NextResponse.json(
        { error: "Failed to cancel deletion" },
        { status: 500 }
      );
  }
}
