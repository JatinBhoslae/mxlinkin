import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/api-auth";

/**
 * POST /api/jobs/interviews/video/record
 * Start or complete a video interview recording
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const bodySchema = z.object({
    interviewId: z.string(),
    action: z.enum(["start", "complete", "upload"]),
    videoUrl: z.string().url().optional(), // Video recording URL after upload
    duration: z.number().optional(), // Duration in seconds
    answers: z.array(z.object({
      questionId: z.string(),
      question: z.string(),
      videoUrl: z.string().url(),
      duration: z.number(),
      recordedAt: z.string()
    })).optional()
  });

  const body = await req.json();
  const validation = bodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues  },
        { status: 400 }
      );
  }

  const { interviewId, action, videoUrl, duration, answers } = validation.data;

  // Get the interview
  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: {
      application: {
        include: {
          user: true,
          job: {
            include: {
              poster: true
            }
          }
        }
      }
    }
  });

  if (!interview) {
    return NextResponse.json(
      { error: "Interview not found" },
      { status: 404 }
    );
  }

  // Verify user is either the applicant or the job poster
  const isApplicant = interview.application.user.id === session.user.id;
  const isRecruiter = interview.application.job.poster.id === session.user.id;

  if (!isApplicant && !isRecruiter) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  // Handle different actions
  if (action === "start") {
    // Mark interview as in progress
    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        status: "IN_PROGRESS",
        interviewType: "video"
      }
    });

    return NextResponse.json({
      success: true,
      interview: updated,
      message: "Video interview started"
    });
  }

  if (action === "upload" && videoUrl && duration) {
    // Store video recording metadata
    const metadata = interview.notes ? JSON.parse(interview.notes as string) : {};
    
    const updatedMetadata = {
      ...metadata,
      recordings: [
        ...(metadata.recordings || []),
        {
          videoUrl,
          duration,
          uploadedAt: new Date(),
          uploadedBy: session.user.id
        }
      ]
    };

    await prisma.interview.update({
      where: { id: interviewId },
      data: {
        notes: JSON.stringify(updatedMetadata)
      }
    });

    return NextResponse.json({
      success: true,
      message: "Video recording uploaded"
    });
  }

  if (action === "complete" && answers) {
    // Complete the video interview with all answers
    const metadata = interview.notes ? JSON.parse(interview.notes as string) : {};
    
    const updatedMetadata = {
      ...metadata,
      completedAt: new Date(),
      answers,
      totalDuration: answers.reduce((sum, a) => sum + a.duration, 0)
    };

    const updated = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        status: "COMPLETED"
      }
    });

    return NextResponse.json({
      success: true,
      interview: updated,
      message: "Video interview completed"
    });
  }

  return NextResponse.json(
        { error: "Invalid action or missing required fields" },
        { status: 400 });
}

/**
 * GET /api/jobs/interviews/video/[interviewId]
 * Get video interview details and recordings
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const interviewId = searchParams.get("interviewId");

  if (!interviewId) {
    return NextResponse.json(
        { error: "Interview ID required" },
        { status: 400 });
  }

  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: {
      application: {
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              profile: {
                select: {
                  headline: true
                }
              }
            }
          },
          job: {
            select: {
              id: true,
              title: true,
              company: true,
              posterId: true
            }
          }
        }
      }
    }
  });

  if (!interview) {
    return NextResponse.json(
        { error: "Interview not found" },
        { status: 404 });
  }

  // Verify access
  const isApplicant = interview.application.user.id === session.user.id;
  const isRecruiter = interview.application.job.posterId === session.user.id;

  if (!isApplicant && !isRecruiter) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  const metadata = interview.notes ? JSON.parse(interview.notes as string) : {};

  return NextResponse.json({
    interview: {
      ...interview,
      metadata
    },
    recordings: metadata.recordings || [],
    answers: metadata.answers || []
  });
}

/**
 * DELETE /api/jobs/interviews/video/[interviewId]
 * Delete a video interview recording
 */
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const interviewId = searchParams.get("interviewId");

  if (!interviewId) {
    return NextResponse.json(
        { error: "Interview ID required" },
        { status: 400 });
  }

  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: {
      application: {
        select: {
          user: true,
          job: true
        }
      }
    }
  });

  if (!interview) {
    return NextResponse.json(
        { error: "Interview not found" },
        { status: 404 });
  }

  // Only applicant or recruiter can delete
  const isApplicant = interview.application.user.id === session.user.id;
  const isRecruiter = interview.application.job.posterId === session.user.id;

  if (!isApplicant && !isRecruiter) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  // Clear video recording data
  await prisma.interview.update({
    where: { id: interviewId },

    data: {
      notes: JSON.stringify({
        deletedBy: session.user.id
      })
    }
  });

  return NextResponse.json({
    success: true,
    message: "Video interview recording deleted"
  });
}
