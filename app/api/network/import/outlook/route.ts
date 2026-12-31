// Connection Import - Outlook Contacts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { fetchOutlookContacts } from '@/lib/import-parser';
import { importConnectionsFromContacts } from '@/lib/data-import-export';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const { accessToken } = await req.json();

    if (!accessToken) {
      return NextResponse.json(
          { error: 'Access token required' },
          { status: 400 });
    }

    const contacts = await fetchOutlookContacts(accessToken);
    const result = await importConnectionsFromContacts(session.user.id, contacts);

    return NextResponse.json({
      success: true,
      source: 'outlook',
      imported: result.imported,
      failed: result.failed,
      total: result.total,
      unmatched: result.failed.filter((item) => item.reason === 'User not found').length,
    });
  } catch (error) {
    console.error('Outlook contacts import error:', error);
    return NextResponse.json(
        { error: 'Failed to import Outlook contacts' },
        { status: 500 });
  }
}
