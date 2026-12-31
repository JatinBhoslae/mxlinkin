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
      select: { id: true, pdfUrl: true },
    });

    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }

    return NextResponse.json({
      certificateId: certId,
      downloadUrl: certificate.pdfUrl ?? `/learning/certificates/${certId}.pdf`,
    });
  } catch (error) {
    console.error('Error downloading certificate:', error);
    return NextResponse.json({ error: 'Failed to download certificate' }, { status: 500 });
  }
}
