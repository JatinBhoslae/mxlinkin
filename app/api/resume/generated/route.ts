import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { listResumes } from '../_runtime';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const resumes = await listResumes(session.user.id);
  return NextResponse.json(resumes);
}
