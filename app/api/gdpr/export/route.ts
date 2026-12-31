import { auth } from "@/lib/api-auth";
import { NextRequest, NextResponse } from "next/server";
import { requestDataExport } from "@/lib/compliance";
import JSZip from "jszip";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    // Fetch all user data using compliance library
    const user = await requestDataExport(session.user.id);

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Create ZIP file with all data
    const zip = new JSZip();
    
    // Add comprehensive user data as JSON
    zip.file("user_data.json", JSON.stringify(user, null, 2));
    
    // Add statistics
    const statistics = {
      exportDate: new Date().toISOString(),
      totalPosts: user.posts?.length || 0,
      totalConnections: (user.connections?.length || 0) + (user.connectionsTo?.length || 0),
      totalNotifications: user.notifications?.length || 0,
      totalCourses: user.courseEnrollments?.length || 0,
      totalApplications: user.jobApplications?.length || 0
    };
    zip.file("statistics.json", JSON.stringify(statistics, null, 2));

    const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });

    return new NextResponse(zipBuffer as any, { headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="mxlinkin-data-export-${new Date().toISOString().split('T')[0]}.zip"`
      }
    });
  } catch (error) {
    console.error("GDPR export error:", error);
    return NextResponse.json(
        { error: "Failed to export data" },
        { status: 500 }
      );
  }
}
