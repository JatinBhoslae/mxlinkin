import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/analytics/jobs/[jobId] - get analytics for a specific job
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { jobId } = await params;

    // Verify user owns the job
    const job = await prisma.job.findUnique({
      where: { id: jobId },

      include: {
        poster: { select: { id: true } },
        applications: {
          select: {
            id: true,
            userId: true,
            status: true,
            appliedAt: true
          }
        }
      }
    });

    if (!job) {
      return NextResponse.json(
        { error: "Job not found" },
        { status: 404 }
      );
    }

    if (job.posterId !== session.user.id) {
      return NextResponse.json(
        { error: "Not authorized to view analytics for this job" },
        { status: 403 }
      );
    }

    // Calculate analytics
    const totalApplications = job.applications.length;
    const uniqueApplicants = new Set(
      job.applications.map((app) => app.userId)
    ).size;

    // Group applications by status
    const applicationsByStatus = job.applications.reduce(
      (acc, app) => {
        acc[app.status] = (acc[app.status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    // Group applications by date
    const applicationsByDate: Record<string, number> = {};
    job.applications.forEach((app) => {
      const dateKey = app.appliedAt.toISOString().split("T")[0];
      applicationsByDate[dateKey] = (applicationsByDate[dateKey] || 0) + 1;
    });

    // Get or create analytics record
    let analytics = await prisma.jobAnalytics.findUnique({
      where: { jobId }
    });

    // Estimate views (in a real app, you'd track this)
    const estimatedViews = totalApplications * 10; // Rough estimate
    const conversionRate =
      estimatedViews > 0 ? (totalApplications / estimatedViews) * 100 : 0;

    if (!analytics) {
      analytics = await prisma.jobAnalytics.create({
        data: {
          jobId,
          views: estimatedViews,
          uniqueViews: estimatedViews,
          applications: totalApplications,
          conversionRate
        }
      });
    } else {
      // Update analytics
      analytics = await prisma.jobAnalytics.update({
        where: { jobId },
        data: {
          applications: totalApplications,
          lastCalculated: new Date()
        }
      });
    }

    return NextResponse.json({
      jobId: job.id,
      title: job.title,
      createdAt: job.createdAt,
      status: job.status,
      totalApplications,
      uniqueApplicants,
      views: analytics.views,
      uniqueViews: analytics.uniqueViews,
      conversionRate: analytics.conversionRate,
      applicationsByStatus,
      applicationsByDate
    });
  } catch (error) {
    console.error("Error fetching job analytics:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
