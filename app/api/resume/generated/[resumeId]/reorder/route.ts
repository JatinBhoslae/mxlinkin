import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { changeResume } from '../../../_runtime';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { resumeId } = await params;
  const body = await req.json().catch(() => ({}));
  const sectionIds: string[] = Array.isArray(body?.sectionIds) ? body.sectionIds : [];

  const rank = new Map(sectionIds.map((id, index) => [id, index]));
  const resume = await changeResume(session.user.id, resumeId, draft => {
    draft.sections.sort((a, b) => (rank.get(a.id) ?? sectionIds.length + a.order) - (rank.get(b.id) ?? sectionIds.length + b.order));
    draft.sections.forEach((section, index) => { section.order = index; });
  });
  if (!resume) {
    return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, sections: resume.sections });
}
