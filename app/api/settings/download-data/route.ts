import { auth } from '@/lib/api-auth';
import { NextResponse } from 'next/server';

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    message: 'Use /api/gdpr/export to download your data archive.',
    exportEndpoint: '/api/gdpr/export',
  });
}
