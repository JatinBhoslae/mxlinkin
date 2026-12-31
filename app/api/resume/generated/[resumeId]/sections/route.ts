import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { getResume } from '../../../_runtime';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ resumeId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { resumeId } = await params;
  const resume = await getResume(session.user.id, resumeId);
  if (!resume) {
    return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
  }

  return NextResponse.json(resume.sections.sort((a, b) => a.order - b.order));
}
