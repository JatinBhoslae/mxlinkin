import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function mapMediaType(fileType: string, mimeType: string) {
  if (mimeType === 'image/gif') return 'gif';
  if (fileType === 'image') return 'image';
  if (fileType === 'video') return 'video';
  return 'document';
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const requestedType = req.nextUrl.searchParams.get('type');

    const uploads = await prisma.upload.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const mapped = uploads.map((upload) => ({
      id: upload.id,
      type: mapMediaType(upload.fileType, upload.mimeType),
      url: upload.filepath,
      thumbnailUrl: upload.fileType === 'video' ? upload.filepath : null,
      fileName: upload.filename,
      sizeBytes: upload.size,
      createdAt: upload.createdAt,
    }));

    const filtered = requestedType ? mapped.filter((item) => item.type === requestedType) : mapped;

    return NextResponse.json(filtered);
  } catch (error) {
    console.error('Error fetching media library:', error);
    return NextResponse.json({ error: 'Failed to fetch media library' }, { status: 500 });
  }
}
