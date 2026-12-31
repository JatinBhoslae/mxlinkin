/**
 * Survey Questions API Routes
 * POST /api/surveys/[surveyId]/questions - Add question
 * PUT /api/surveys/[surveyId]/questions/[questionId] - Update question
 * DELETE /api/surveys/[surveyId]/questions/[questionId] - Delete question
 * POST /api/surveys/[surveyId]/questions/reorder - Reorder questions
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import {
  addQuestion,
  canEditSurvey,
} from '@/lib/survey-service';
import type { CreateQuestionData } from '@/lib/survey-service';

interface RouteParams {
  params: Promise<{
    surveyId: string;
  }>;
}

/**
 * POST /api/surveys/[surveyId]/questions
 * Add question to survey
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
    const data: CreateQuestionData = {
      questionType: body.questionType,
      questionText: body.questionText,
      description: body.description,
      imageUrl: body.imageUrl,
      videoUrl: body.videoUrl,
      order: body.order,
      isRequired: body.isRequired,
      enableOther: body.enableOther,
      minSelections: body.minSelections,
      maxSelections: body.maxSelections,
      minValue: body.minValue,
      maxValue: body.maxValue,
      stepValue: body.stepValue,
      minLength: body.minLength,
      maxLength: body.maxLength,
      validationRegex: body.validationRegex,
      validationMessage: body.validationMessage,
      branchingLogic: body.branchingLogic,
      randomizeOptions: body.randomizeOptions,
      displayLogic: body.displayLogic,
      metadata: body.metadata,
      options: body.options,
    };

    const question = await addQuestion(surveyId, data);

    return NextResponse.json({ question }, { status: 201 });
  } catch (error) {
    console.error('Error adding question:', error);
    return NextResponse.json(
      { error: 'Failed to add question' },
      { status: 500 }
    );
  }
}
