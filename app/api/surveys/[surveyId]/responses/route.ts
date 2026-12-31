/**
 * Survey Responses API Route
 * GET /api/surveys/[surveyId]/responses - Get all survey responses
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import {
  getSurveyResponses,
  canEditSurvey,
} from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
  }>;
}

/**
 * GET /api/surveys/[surveyId]/responses
 * Get all responses for a survey
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { surveyId } = await params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user can view responses (must be creator)
    const canView = await canEditSurvey(surveyId, session.user.id);

    if (!canView) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') as any;

    const filters = {
      status,
    };

    const responses = await getSurveyResponses(surveyId, filters);

    return NextResponse.json({ responses });
  } catch (error) {
    console.error('Error fetching responses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch responses' },
      { status: 500 }
    );
  }
}
