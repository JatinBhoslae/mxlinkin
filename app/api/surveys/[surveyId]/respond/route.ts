/**
 * Survey Response API Routes
 * POST /api/surveys/[surveyId]/respond - Start survey response
 * POST /api/surveys/[surveyId]/respond/[responseId] - Submit answer
 * POST /api/surveys/[surveyId]/respond/[responseId]/complete - Complete survey
 * GET /api/surveys/[surveyId]/respond/[responseId] - Get response with answers
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import {
  startSurveyResponse,
  submitAnswer,
  completeSurveyResponse,
  getSurveyResponse,
  canAccessSurvey,
} from '@/lib/survey-service';
import type { SubmitAnswerData } from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
  }>;
}

/**
 * POST /api/surveys/[surveyId]/respond
 * Start survey response
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { surveyId } = await params;
    const session = await auth();

    // Check if user can access survey
    const canView = await canAccessSurvey(surveyId, session?.user?.id || null);

    if (!canView) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const metadata = {
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      userAgent: req.headers.get('user-agent') || undefined,
      referrer: req.headers.get('referer') || undefined,
      isAnonymous: body.isAnonymous,
    };

    const response = await startSurveyResponse(
      surveyId,
      session?.user?.id || null,
      metadata
    );

    return NextResponse.json({ response }, { status: 201 });
  } catch (error: any) {
    console.error('Error starting survey response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to start survey' },
      { status: 500 }
    );
  }
}
