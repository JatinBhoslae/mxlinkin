/**
 * Survey Analytics API Route
 * GET /api/surveys/[surveyId]/analytics - Get survey analytics
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import {
  updateSurveyAnalytics,
  canEditSurvey,
  getSurveyById,
  getQuestionAnalytics,
} from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
  }>;
}

/**
 * GET /api/surveys/[surveyId]/analytics
 * Get comprehensive survey analytics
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

    // Check if user can view analytics (must be creator)
    const canView = await canEditSurvey(surveyId, session.user.id);

    if (!canView) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Update analytics before returning
    const analytics = await updateSurveyAnalytics(surveyId);

    // Get survey with questions for question-level analytics
    const survey = await getSurveyById(surveyId, true);

    if (!survey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      );
    }

    // Get analytics for each question
    const questionAnalytics = await Promise.all(
      survey.questions.map((q) => getQuestionAnalytics(q.id))
    );

    return NextResponse.json({
      analytics,
      questionAnalytics,
      survey: {
        id: survey.id,
        title: survey.title,
        status: survey.status,
        publishedAt: survey.publishedAt,
        viewCount: survey.viewCount,
        responseCount: survey.responseCount,
        completionRate: survey.completionRate,
      },
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
