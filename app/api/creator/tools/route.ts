import { auth } from '@/lib/api-auth';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json([
    {
      id: 'creator-mode',
      name: 'Creator Mode',
      description: 'Creator analytics and publishing tools',
      status: 'enabled',
      category: 'core',
    },
  ]);
}
