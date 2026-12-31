import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json([
    {
      id: 'q1',
      question: 'Sample assessment question',
      options: ['A', 'B', 'C', 'D'],
      order: 1,
    },
  ]);
}
