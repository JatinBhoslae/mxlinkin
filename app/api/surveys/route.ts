/**
 * Survey API Routes
 * POST /api/surveys - Create new survey
 * GET /api/surveys - List surveys
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { createSurvey, getSurveysByCreator } from '@/lib/survey-service';
import type { CreateSurveyData } from '@/lib/survey-service';

/**
 * POST /api/surveys
 * Create new survey
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const data: CreateSurveyData = {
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

    const survey = await createSurvey(session.user.id, data);

    return NextResponse.json({ survey }, { status: 201 });
  } catch (error) {
    console.error('Error creating survey:', error);
    return NextResponse.json(
      { error: 'Failed to create survey' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/surveys
 * List surveys for authenticated user
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') as any;

    const surveys = await getSurveysByCreator(session.user.id, status);

    return NextResponse.json({ surveys });
  } catch (error) {
    console.error('Error fetching surveys:', error);
    return NextResponse.json(
      { error: 'Failed to fetch surveys' },
      { status: 500 }
    );
  }
}
