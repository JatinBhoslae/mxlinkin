// Connection Import - CSV Upload
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { importConnectionsFromCSV } from '@/lib/data-import-export';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
          { error: 'CSV file is required' },
          { status: 400 });
    }

    const csvContent = await file.text();
    const result = await importConnectionsFromCSV(session.user.id, csvContent);

    return NextResponse.json({
      success: true,
      source: 'csv',
      imported: result.imported,
      failed: result.failed,
      total: result.imported + result.failed.length,
      unmatched: result.failed.filter((item) => item.reason === 'User not found').length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to import CSV contacts';
    const status = message.includes('email') ? 400 : 500;

    return NextResponse.json(
        { error: message },
        { status });
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  return NextResponse.json({
    supportedColumns: ['email', 'name', 'company', 'position', 'note'],
    requiredColumns: ['email'],
    sample: 'email,name,company,position,note\\nalice@example.com,Alice,Acme,Engineer,Met at conference'
  }, { status: 200 });
}
