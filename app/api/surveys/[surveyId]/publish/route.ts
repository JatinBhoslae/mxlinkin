/**
 * Survey Publish API Route
 * POST /api/surveys/[surveyId]/publish - Publish survey
 * POST /api/surveys/[surveyId]/close - Close survey
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import {
  publishSurvey,
  closeSurvey,
  canEditSurvey,
} from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
  }>;
}

/**
 * POST /api/surveys/[surveyId]/publish
 * Publish survey
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { surveyId } = await params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user can edit survey
    const canEdit = await canEditSurvey(surveyId, session.user.id);

    if (!canEdit) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const action = body.action; // 'publish' or 'close'

    let survey;
    if (action === 'close') {
      survey = await closeSurvey(surveyId);
    } else {
      survey = await publishSurvey(surveyId);
    }

    return NextResponse.json({ survey });
  } catch (error) {
    console.error('Error publishing/closing survey:', error);
    return NextResponse.json(
      { error: 'Failed to update survey status' },
      { status: 500 }
    );
  }
}
