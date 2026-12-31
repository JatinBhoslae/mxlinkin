import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { getResume } from '../../../_runtime';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { resumeId } = await params;
  const body = await req.json().catch(() => ({}));
  const email = typeof body?.email === 'string' ? body.email : null;

  const resume = await getResume(session.user.id, resumeId);
  if (!resume) {
    return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
  }

  if (!email) {
    return NextResponse.json({ error: 'email is required' }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    message: 'Resume shared',
    data: {
      resumeId,
      email,
      sharedAt: new Date().toISOString(),
    },
  });
}
