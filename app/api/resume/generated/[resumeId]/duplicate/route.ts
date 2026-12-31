import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { getResume, getResumeOriginal, insertResume } from '../../../_runtime';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ resumeId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { resumeId } = await params;
  const original = await getResume(session.user.id, resumeId);
  if (!original) {
    return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
  }

  const now = new Date().toISOString();
  const duplicate = {
    ...original,
    id: crypto.randomUUID(),
    title: `${(original.title ?? 'Generated Resume').slice(0, 113)} (Copy)`,
    downloadUrl: undefined,
    previewUrl: undefined,
    sections: original.sections.map((section) => ({ ...section })),
    generatedAt: now,
    updatedAt: now,
  };

  const file = original.originalFile ? await getResumeOriginal(session.user.id, resumeId) : null;
  if (original.originalFile && !file) return NextResponse.json({ error: 'Original file not found' }, { status: 404 });
  await insertResume(duplicate, file?.bytes);

  return NextResponse.json({ success: true, resume: duplicate }, { status: 201 });
}
