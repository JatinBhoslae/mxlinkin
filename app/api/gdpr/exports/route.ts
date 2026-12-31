import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL('/api/gdpr/export', req.url);
  const response = await fetch(url, {
    headers: {
      cookie: req.headers.get('cookie') || '',
    },
  });

  if (!response.ok) {
    return NextResponse.json({ error: 'Failed to export data' }, { status: response.status });
  }

  const buffer = await response.arrayBuffer();
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/zip',
      'Content-Disposition':
        response.headers.get('Content-Disposition') ||
        `attachment; filename="mxlinkin-data-export-${new Date().toISOString().split('T')[0]}.zip"`,
    },
  });
}

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ success: true, exportEndpoint: '/api/gdpr/export' });
}
