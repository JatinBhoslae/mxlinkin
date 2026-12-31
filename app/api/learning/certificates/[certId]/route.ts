import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ certId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { certId } = await params;
    const certificate = await prisma.certificate.findFirst({
      where: {
        id: certId,
        enrollment: { userId: session.user.id },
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
              },
            },
          },
        },
      },
    });

    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }

    return NextResponse.json({
      id: certificate.id,
      certificateNumber: certificate.certificateNumber,
      issuedAt: certificate.issuedAt,
      expiresAt: certificate.expiresAt,
      verificationUrl: certificate.verificationUrl,
      pdfUrl: certificate.pdfUrl,
      metadata: certificate.metadata,
      course: certificate.enrollment.course,
      completedAt: certificate.enrollment.completedAt,
    });
  } catch (error) {
    console.error('Error fetching certificate detail:', error);
    return NextResponse.json({ error: 'Failed to fetch certificate detail' }, { status: 500 });
  }
}
