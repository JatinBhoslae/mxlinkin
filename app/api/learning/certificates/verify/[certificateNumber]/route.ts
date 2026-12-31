import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/learning/certificates/verify/[certificateNumber] - verify certificate
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ certificateNumber: string }> },
) {
  try {
    const { certificateNumber } = await params;

    const certificate = await prisma.certificate.findUnique({
      where: { certificateNumber },
      include: {
        enrollment: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            },
            course: {
              select: {
                id: true,
                title: true,
                description: true,
                level: true,
                duration: true,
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
      }
    });

    if (!certificate) {
      return NextResponse.json(
        { error: "Certificate not found", valid: false },
        { status: 404 }
      );
    }

    // Check if certificate is expired
    const isExpired =
      certificate.expiresAt && new Date(certificate.expiresAt) < new Date();

    return NextResponse.json({
      valid: !isExpired,
      certificate: {
        certificateNumber: certificate.certificateNumber,
        issuedAt: certificate.issuedAt,
        expiresAt: certificate.expiresAt,
        expired: isExpired,
        recipient: {
          name: certificate.enrollment.user.name,
          email: certificate.enrollment.user.email,
          image: certificate.enrollment.user.image
        },
        course: {
          title: certificate.enrollment.course.title,
          description: certificate.enrollment.course.description,
          level: certificate.enrollment.course.level,
          duration: certificate.enrollment.course.duration,
          instructor: certificate.enrollment.course.instructor
        },
        completedAt: certificate.enrollment.completedAt,
        metadata: certificate.metadata
      }
    });
  } catch (error) {
    console.error("Error verifying certificate:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
