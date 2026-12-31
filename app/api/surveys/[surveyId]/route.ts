/**
 * Survey Details API Routes
 * GET /api/surveys/[surveyId] - Get survey details
 * PUT /api/surveys/[surveyId] - Update survey
 * DELETE /api/surveys/[surveyId] - Delete survey
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import {
  getSurveyById,
  updateSurvey,
  deleteSurvey,
  canEditSurvey,
  canAccessSurvey,
} from '@/lib/survey-service';
import type { CreateSurveyData } from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
  }>;
}

/**
 * GET /api/surveys/[surveyId]
 * Get survey details
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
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

    const { searchParams } = new URL(req.url);
    const includeAnalytics = searchParams.get('includeAnalytics') === 'true';

    const survey = await getSurveyById(surveyId, includeAnalytics);

    if (!survey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ survey });
  } catch (error) {
    console.error('Error fetching survey:', error);
    return NextResponse.json(
      { error: 'Failed to fetch survey' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/surveys/[surveyId]
 * Update survey
 */
export async function PUT(req: NextRequest, { params }: RouteParams) {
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
    const data: Partial<CreateSurveyData> = {
      title: body.title,
      description: body.description,
      coverImage: body.coverImage,
      accessType: body.accessType,
      allowedUserIds: body.allowedUserIds,
      allowAnonymous: body.allowAnonymous,
      requireLogin: body.requireLogin,
      maxResponses: body.maxResponses,
      startDate: body.startDate ? new Date(body.startDate) : undefined,
      endDate: body.endDate ? new Date(body.endDate) : undefined,
      estimatedDuration: body.estimatedDuration,
      enableBranching: body.enableBranching,
      showProgressBar: body.showProgressBar,
      shuffleQuestions: body.shuffleQuestions,
      shuffleOptions: body.shuffleOptions,
      thankYouMessage: body.thankYouMessage,
      redirectUrl: body.redirectUrl,
      notifyOnResponse: body.notifyOnResponse,
      tags: body.tags,
      metadata: body.metadata,
    };

    const survey = await updateSurvey(surveyId, data);

    return NextResponse.json({ survey });
  } catch (error) {
    console.error('Error updating survey:', error);
    return NextResponse.json(
      { error: 'Failed to update survey' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/surveys/[surveyId]
 * Delete survey
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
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

    await deleteSurvey(surveyId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting survey:', error);
    return NextResponse.json(
      { error: 'Failed to delete survey' },
      { status: 500 }
    );
  }
}
