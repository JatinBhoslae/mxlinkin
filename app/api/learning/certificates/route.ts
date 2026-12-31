import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/learning/certificates - get user's certificates
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const certificates = await prisma.certificate.findMany({
      where: {
        enrollment: {
          userId: session.user.id
        }
      },
      include: {
        enrollment: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                description: true,
                level: true,
                instructor: {
                  select: {
                    id: true,
                    name: true,
                    image: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        issuedAt: "desc"
      }
    });

    return NextResponse.json(
      certificates.map((cert) => ({
        id: cert.id,
        certificateNumber: cert.certificateNumber,
        issuedAt: cert.issuedAt,
        expiresAt: cert.expiresAt,
        verificationUrl: cert.verificationUrl,
        pdfUrl: cert.pdfUrl,
        course: {
          id: cert.enrollment.course.id,
          title: cert.enrollment.course.title,
          description: cert.enrollment.course.description,
          level: cert.enrollment.course.level,
          instructor: cert.enrollment.course.instructor
        },
        completedAt: cert.enrollment.completedAt
      }))
    );
  } catch (error) {
    console.error("Error fetching certificates:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
