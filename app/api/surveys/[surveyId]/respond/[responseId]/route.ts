/**
 * Survey Response Answer API Routes
 * POST /api/surveys/[surveyId]/respond/[responseId] - Submit answer
 * POST /api/surveys/[surveyId]/respond/[responseId]/complete - Complete survey
 * GET /api/surveys/[surveyId]/respond/[responseId] - Get response
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  submitAnswer,
  completeSurveyResponse,
  getSurveyResponse,
} from '@/lib/survey-service';
import type { SubmitAnswerData } from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
    responseId: string;
  }>;
}

/**
 * POST /api/surveys/[surveyId]/respond/[responseId]
 * Submit answer to question
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { responseId } = await params;
    const body = await req.json();

    const data: SubmitAnswerData = {
      questionId: body.questionId,
      optionId: body.optionId,
      answerText: body.answerText,
      answerNumber: body.answerNumber,
      answerDate: body.answerDate ? new Date(body.answerDate) : undefined,
      answerJson: body.answerJson,
      timeTaken: body.timeTaken,
      metadata: body.metadata,
    };

    const answer = await submitAnswer(responseId, data);

    return NextResponse.json({ answer });
  } catch (error) {
    console.error('Error submitting answer:', error);
    return NextResponse.json(
      { error: 'Failed to submit answer' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/surveys/[surveyId]/respond/[responseId]
 * Get response with answers
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { responseId } = await params;

    const response = await getSurveyResponse(responseId);

    if (!response) {
      return NextResponse.json(
        { error: 'Response not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ response });
  } catch (error) {
    console.error('Error fetching response:', error);
    return NextResponse.json(
      { error: 'Failed to fetch response' },
      { status: 500 }
    );
  }
}
