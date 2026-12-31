/**
 * Survey Response Complete API Route
 * POST /api/surveys/[surveyId]/respond/[responseId]/complete - Complete survey response
 */

import { NextRequest, NextResponse } from 'next/server';
import { completeSurveyResponse } from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
    responseId: string;
  }>;
}

/**
 * POST /api/surveys/[surveyId]/respond/[responseId]/complete
 * Complete survey response and calculate analytics
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { surveyId, responseId } = await params;

    const response = await completeSurveyResponse(responseId);

    return NextResponse.json({ response });
  } catch (error: any) {
    console.error('Error completing survey response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to complete survey' },
      { status: 500 }
    );
  }
}
