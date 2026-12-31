// Resume Parse API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.text && !body?.fileUrl) {
    return NextResponse.json({ error: 'Provide text or fileUrl' }, { status: 400 });
  }

  const rawText = body.text || '';

  // Basic extraction heuristics (production would use an ML parser)
  const emailMatch = rawText.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  const phoneMatch = rawText.match(/[\+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,}/);
  const lines = rawText.split('\n').map((l: string) => l.trim()).filter(Boolean);

  return NextResponse.json({
    success: true,
    data: {
      name: lines[0] || null,
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[0] : null,
      sections: lines.length,
      rawLineCount: lines.length,
      note: 'Basic extraction — integrate ML parser for production accuracy',
    },
  });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  return NextResponse.json({
    supportedFormats: ['text/plain'],
    note: 'POST with { text } to parse a resume',
  });
}
