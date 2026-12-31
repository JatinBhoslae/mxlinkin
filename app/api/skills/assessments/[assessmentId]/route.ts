import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ assessmentId: string }> },
) {
  const { assessmentId } = await params;
  return NextResponse.json({
    id: assessmentId,
    skillId: assessmentId,
    skillName: 'Assessment',
    totalQuestions: 10,
    passingScore: 70,
  });
}
