import { auth } from '@/lib/api-auth';
import { NextResponse } from 'next/server';
import { requestAccountDeletion } from '@/lib/compliance';

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const result = await requestAccountDeletion(session.user.id, 30);
  return NextResponse.json({ success: true, scheduledFor: result.scheduledFor });
}
