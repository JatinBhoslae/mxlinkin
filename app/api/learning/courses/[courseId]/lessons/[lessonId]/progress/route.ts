import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/learning/courses/[courseId]/lessons/[lessonId]/progress - Mark lesson complete/update progress
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { courseId, lessonId } = await params;

    // Check if user is enrolled in the course
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: "You must be enrolled to track progress" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { completed, watchedDuration } = body;

    // Update or create progress
    const progress = await prisma.lessonProgress.upsert({
      where: {
        lessonId_enrollmentId: {
          lessonId,
          enrollmentId: enrollment.id
        }
      },
      update: {
        completed: completed ?? undefined,
        completedAt: completed ? new Date() : null,
        watchedDuration: watchedDuration ?? undefined
      },
      create: {
        lessonId,
        enrollmentId: enrollment.id,
        completed: completed || false,
        completedAt: completed ? new Date() : null,
        watchedDuration
      }
    });

    // Check if all lessons in the course are completed
    const allLessons = await prisma.lesson.findMany({
      where: { courseId },
      select: { id: true }
    });

    const completedLessons = await prisma.lessonProgress.count({
      where: {
        enrollmentId: enrollment.id,
        completed: true
      }
    });

    // If all lessons completed, mark enrollment as complete and generate certificate
    if (completedLessons === allLessons.length && !enrollment.completedAt) {
      await prisma.courseEnrollment.update({
        where: { id: enrollment.id },
        data: { completedAt: new Date() }
      });

      // Generate certificate
      const certificateNumber = `CERT-${courseId.substring(0, 8)}-${session.user.id.substring(0, 8)}-${Date.now()}`;
      
      await prisma.certificate.create({
        data: {
          enrollmentId: enrollment.id,
          certificateNumber,
          verificationUrl: `${process.env.NEXTAUTH_URL}/learning/certificates/verify/${certificateNumber}`
        }
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId: session.user.id,
          type: "COURSE_COMPLETED",
          data: {
            courseId,
            certificateNumber
          }
        }
      });
    }

    return NextResponse.json({ progress });
  } catch (error) {
    console.error("Error updating lesson progress:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
