import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { startSurveyResponse, submitAnswer } from '@/lib/survey-service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ surveyId: string }> },
) {
  const { surveyId } = await params;
  const session = await auth();
  const body = await req.json().catch(() => ({}));

  const response = await startSurveyResponse(surveyId, session?.user?.id ?? null, {
    userAgent: req.headers.get('user-agent') ?? undefined,
    isAnonymous: !session?.user?.id,
  });

  const optionId = Array.isArray(body?.optionIds) && body.optionIds.length > 0 ? body.optionIds[0] : undefined;
  const answer = await submitAnswer(response.id, {
    questionId: body?.questionId,
    optionId,
    answerJson: Array.isArray(body?.optionIds) ? { optionIds: body.optionIds } : undefined,
  });

  return NextResponse.json({ success: true, response, answer });
}
