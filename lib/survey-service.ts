/**
 * Survey Service
 * Handles all survey-related business logic including creation, management, 
 * responses, analytics, and access control
 */

import { prisma } from '@/lib/prisma';
import type { 
  Survey, 
  SurveyQuestion, 
  SurveyQuestionOption, 
  SurveyResponse,
  SurveyAnswer,
  SurveyAnalytics,
  SurveyStatus,
  SurveyAccessType,
  SurveyQuestionType,
  SurveyResponseStatus 
} from '@prisma/client';

// ============================================================================
// TYPES
// ============================================================================

export interface CreateSurveyData {
  title: string;
  description?: string;
  coverImage?: string;
  accessType?: SurveyAccessType;
  allowedUserIds?: string[];
  allowAnonymous?: boolean;
  requireLogin?: boolean;
  maxResponses?: number;
  startDate?: Date;
  endDate?: Date;
  estimatedDuration?: number;
  enableBranching?: boolean;
  showProgressBar?: boolean;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  thankYouMessage?: string;
  redirectUrl?: string;
  notifyOnResponse?: boolean;
  tags?: string[];
  metadata?: any;
}

export interface CreateQuestionData {
  questionType: SurveyQuestionType;
  questionText: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  order: number;
  isRequired?: boolean;
  enableOther?: boolean;
  minSelections?: number;
  maxSelections?: number;
  minValue?: number;
  maxValue?: number;
  stepValue?: number;
  minLength?: number;
  maxLength?: number;
  validationRegex?: string;
  validationMessage?: string;
  branchingLogic?: any;
  randomizeOptions?: boolean;
  displayLogic?: any;
  metadata?: any;
  options?: CreateQuestionOptionData[];
}

export interface CreateQuestionOptionData {
  optionText: string;
  order: number;
  imageUrl?: string;
  value?: string;
  isCorrect?: boolean;
  score?: number;
  metadata?: any;
}

export interface SubmitAnswerData {
  questionId: string;
  optionId?: string;
  answerText?: string;
  answerNumber?: number;
  answerDate?: Date;
  answerJson?: any;
  timeTaken?: number;
  metadata?: any;
}

export interface SurveyWithDetails extends Survey {
  questions: (SurveyQuestion & {
    options: SurveyQuestionOption[];
  })[];
  _count: {
    responses: number;
  };
}

// ============================================================================
// SURVEY CRUD OPERATIONS
// ============================================================================

/**
 * Create a new survey
 */
export async function createSurvey(
  creatorId: string,
  data: CreateSurveyData
): Promise<Survey> {
  const survey = await prisma.survey.create({
    data: {
      creatorId,
      title: data.title,
      description: data.description,
      coverImage: data.coverImage,
      accessType: data.accessType || 'PUBLIC',
      allowedUserIds: data.allowedUserIds || [],
      allowAnonymous: data.allowAnonymous ?? false,
      requireLogin: data.requireLogin ?? true,
      maxResponses: data.maxResponses,
      startDate: data.startDate,
      endDate: data.endDate,
      estimatedDuration: data.estimatedDuration,
      enableBranching: data.enableBranching ?? false,
      showProgressBar: data.showProgressBar ?? true,
      shuffleQuestions: data.shuffleQuestions ?? false,
      shuffleOptions: data.shuffleOptions ?? false,
      thankYouMessage: data.thankYouMessage,
      redirectUrl: data.redirectUrl,
      notifyOnResponse: data.notifyOnResponse ?? false,
      tags: data.tags || [],
      metadata: data.metadata,
      status: 'DRAFT',
    },
  });

  return survey;
}

/**
 * Get survey by ID with full details
 */
export async function getSurveyById(
  surveyId: string,
  includeAnalytics: boolean = false
): Promise<SurveyWithDetails | null> {
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: {
      questions: {
        include: {
          options: {
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { order: 'asc' },
      },
      analytics: includeAnalytics,
      _count: {
        select: { responses: true },
      },
    },
  });

  return survey as SurveyWithDetails | null;
}

/**
 * Get surveys by creator
 */
export async function getSurveysByCreator(
  creatorId: string,
  status?: SurveyStatus
): Promise<Survey[]> {
  const surveys = await prisma.survey.findMany({
    where: {
      creatorId,
      ...(status && { status }),
    },
    include: {
      _count: {
        select: { responses: true, questions: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return surveys;
}

/**
 * Update survey
 */
export async function updateSurvey(
  surveyId: string,
  data: Partial<CreateSurveyData>
): Promise<Survey> {
  const survey = await prisma.survey.update({
    where: { id: surveyId },
    data: {
      ...data,
      updatedAt: new Date(),
    },
  });

  return survey;
}

/**
 * Delete survey
 */
export async function deleteSurvey(surveyId: string): Promise<void> {
  await prisma.survey.delete({
    where: { id: surveyId },
  });
}

/**
 * Publish survey
 */
export async function publishSurvey(surveyId: string): Promise<Survey> {
  const survey = await prisma.survey.update({
    where: { id: surveyId },
    data: {
      status: 'PUBLISHED',
      publishedAt: new Date(),
    },
  });

  return survey;
}

/**
 * Close survey
 */
export async function closeSurvey(surveyId: string): Promise<Survey> {
  const survey = await prisma.survey.update({
    where: { id: surveyId },
    data: {
      status: 'CLOSED',
      closedAt: new Date(),
    },
  });

  return survey;
}

// ============================================================================
// QUESTION MANAGEMENT
// ============================================================================

/**
 * Add question to survey
 */
export async function addQuestion(
  surveyId: string,
  data: CreateQuestionData
): Promise<SurveyQuestion> {
  const { options, ...questionData } = data;

  const question = await prisma.surveyQuestion.create({
    data: {
      surveyId,
      ...questionData,
      options: options
        ? {
            create: options,
          }
        : undefined,
    },
    include: {
      options: true,
    },
  });

  return question;
}

/**
 * Update question
 */
export async function updateQuestion(
  questionId: string,
  data: Partial<CreateQuestionData>
): Promise<SurveyQuestion> {
  const { options, ...questionData } = data;

  const question = await prisma.surveyQuestion.update({
    where: { id: questionId },
    data: questionData,
  });

  return question;
}

/**
 * Delete question
 */
export async function deleteQuestion(questionId: string): Promise<void> {
  await prisma.surveyQuestion.delete({
    where: { id: questionId },
  });
}

/**
 * Reorder questions
 */
export async function reorderQuestions(
  questionOrders: { id: string; order: number }[]
): Promise<void> {
  await prisma.$transaction(
    questionOrders.map(({ id, order }) =>
      prisma.surveyQuestion.update({
        where: { id },
        data: { order },
      })
    )
  );
}

/**
 * Add option to question
 */
export async function addQuestionOption(
  questionId: string,
  data: CreateQuestionOptionData
): Promise<SurveyQuestionOption> {
  const option = await prisma.surveyQuestionOption.create({
    data: {
      questionId,
      ...data,
    },
  });

  return option;
}

/**
 * Update question option
 */
export async function updateQuestionOption(
  optionId: string,
  data: Partial<CreateQuestionOptionData>
): Promise<SurveyQuestionOption> {
  const option = await prisma.surveyQuestionOption.update({
    where: { id: optionId },
    data,
  });

  return option;
}

/**
 * Delete question option
 */
export async function deleteQuestionOption(optionId: string): Promise<void> {
  await prisma.surveyQuestionOption.delete({
    where: { id: optionId },
  });
}

// ============================================================================
// RESPONSE MANAGEMENT
// ============================================================================

/**
 * Start survey response
 */
export async function startSurveyResponse(
  surveyId: string,
  userId: string | null,
  metadata?: {
    ipAddress?: string;
    userAgent?: string;
    referrer?: string;
    isAnonymous?: boolean;
  }
): Promise<SurveyResponse> {
  // Check if survey is accessible
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
  });

  if (!survey) {
    throw new Error('Survey not found');
  }

  if (survey.status !== 'PUBLISHED') {
    throw new Error('Survey is not published');
  }

  if (survey.startDate && new Date() < survey.startDate) {
    throw new Error('Survey has not started yet');
  }

  if (survey.endDate && new Date() > survey.endDate) {
    throw new Error('Survey has ended');
  }

  if (survey.maxResponses && survey.responseCount >= survey.maxResponses) {
    throw new Error('Survey has reached maximum responses');
  }

  // Increment view count
  await prisma.survey.update({
    where: { id: surveyId },
    data: {
      viewCount: { increment: 1 },
    },
  });

  // Create response
  const response = await prisma.surveyResponse.create({
    data: {
      surveyId,
      userId,
      isAnonymous: metadata?.isAnonymous ?? false,
      ipAddress: metadata?.ipAddress,
      userAgent: metadata?.userAgent,
      referrer: metadata?.referrer,
      status: 'IN_PROGRESS',
    },
  });

  return response;
}

/**
 * Submit answer to survey question
 */
export async function submitAnswer(
  responseId: string,
  data: SubmitAnswerData
): Promise<SurveyAnswer> {
  // Check if answer already exists for this question
  const existingAnswer = await prisma.surveyAnswer.findFirst({
    where: {
      responseId,
      questionId: data.questionId,
    },
  });

  if (existingAnswer) {
    // Update existing answer
    return await prisma.surveyAnswer.update({
      where: { id: existingAnswer.id },
      data: {
        optionId: data.optionId,
        answerText: data.answerText,
        answerNumber: data.answerNumber,
        answerDate: data.answerDate,
        answerJson: data.answerJson,
        timeTaken: data.timeTaken,
        metadata: data.metadata,
        updatedAt: new Date(),
      },
    });
  }

  // Create new answer
  const answer = await prisma.surveyAnswer.create({
    data: {
      responseId,
      questionId: data.questionId,
      optionId: data.optionId,
      answerText: data.answerText,
      answerNumber: data.answerNumber,
      answerDate: data.answerDate,
      answerJson: data.answerJson,
      timeTaken: data.timeTaken,
      metadata: data.metadata,
    },
  });

  // Update response progress
  await prisma.surveyResponse.update({
    where: { id: responseId },
    data: {
      lastQuestionId: data.questionId,
      updatedAt: new Date(),
    },
  });

  return answer;
}

/**
 * Complete survey response
 */
export async function completeSurveyResponse(
  responseId: string
): Promise<SurveyResponse> {
  const response = await prisma.surveyResponse.findUnique({
    where: { id: responseId },
    include: {
      survey: true,
    },
  });

  if (!response) {
    throw new Error('Response not found');
  }

  const completionTime = Math.floor(
    (new Date().getTime() - response.startedAt.getTime()) / 1000
  );

  // Update response
  const updatedResponse = await prisma.surveyResponse.update({
    where: { id: responseId },
    data: {
      status: 'COMPLETED',
      submittedAt: new Date(),
      completionTime,
    },
  });

  // Update survey stats
  await prisma.survey.update({
    where: { id: response.surveyId },
    data: {
      responseCount: { increment: 1 },
    },
  });

  // Update analytics
  await updateSurveyAnalytics(response.surveyId);

  return updatedResponse;
}

/**
 * Get survey response with answers
 */
export async function getSurveyResponse(
  responseId: string
): Promise<SurveyResponse | null> {
  const response = await prisma.surveyResponse.findUnique({
    where: { id: responseId },
    include: {
      answers: {
        include: {
          question: true,
          option: true,
        },
      },
      survey: {
        include: {
          questions: {
            include: {
              options: true,
            },
            orderBy: { order: 'asc' },
          },
        },
      },
    },
  });

  return response;
}

/**
 * Get all responses for a survey
 */
export async function getSurveyResponses(
  surveyId: string,
  filters?: {
    status?: SurveyResponseStatus;
    userId?: string;
    startDate?: Date;
    endDate?: Date;
  }
): Promise<SurveyResponse[]> {
  const responses = await prisma.surveyResponse.findMany({
    where: {
      surveyId,
      ...(filters?.status && { status: filters.status }),
      ...(filters?.userId && { userId: filters.userId }),
      ...(filters?.startDate && {
        submittedAt: { gte: filters.startDate },
      }),
      ...(filters?.endDate && {
        submittedAt: { lte: filters.endDate },
      }),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      answers: {
        include: {
          question: true,
          option: true,
        },
      },
    },
    orderBy: { submittedAt: 'desc' },
  });

  return responses;
}

// ============================================================================
// ANALYTICS
// ============================================================================

/**
 * Update survey analytics
 */
export async function updateSurveyAnalytics(surveyId: string): Promise<SurveyAnalytics> {
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
    include: {
      responses: {
        include: {
          answers: true,
        },
      },
      questions: true,
    },
  });

  if (!survey) {
    throw new Error('Survey not found');
  }

  const completedResponses = survey.responses.filter(
    (r) => r.status === 'COMPLETED'
  );
  const partialResponses = survey.responses.filter(
    (r) => r.status === 'IN_PROGRESS' || r.status === 'ABANDONED'
  );

  const totalViews = survey.viewCount;
  const totalResponses = survey.responses.length;
  const completionRate = totalViews > 0 ? (completedResponses.length / totalViews) * 100 : 0;
  const dropoffRate = 100 - completionRate;

  const completionTimes = completedResponses
    .filter((r) => r.completionTime)
    .map((r) => r.completionTime!);
  
  const averageCompletionTime = completionTimes.length > 0
    ? completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length
    : null;

  // Find top dropoff question
  const questionAnswerCounts: Record<string, number> = {};
  survey.responses.forEach((response) => {
    response.answers.forEach((answer) => {
      questionAnswerCounts[answer.questionId] =
        (questionAnswerCounts[answer.questionId] || 0) + 1;
    });
  });

  let topDropoffQuestionId: string | null = null;
  let maxDropoff = 0;
  
  for (let i = 0; i < survey.questions.length - 1; i++) {
    const currentQuestionCount = questionAnswerCounts[survey.questions[i].id] || 0;
    const nextQuestionCount = questionAnswerCounts[survey.questions[i + 1].id] || 0;
    const dropoff = currentQuestionCount - nextQuestionCount;
    
    if (dropoff > maxDropoff) {
      maxDropoff = dropoff;
      topDropoffQuestionId = survey.questions[i].id;
    }
  }

  // Responses by day
  const responsesByDay: Record<string, number> = {};
  completedResponses.forEach((response) => {
    if (response.submittedAt) {
      const date = response.submittedAt.toISOString().split('T')[0];
      responsesByDay[date] = (responsesByDay[date] || 0) + 1;
    }
  });

  // Responses by hour
  const responsesByHour: Record<number, number> = {};
  completedResponses.forEach((response) => {
    if (response.submittedAt) {
      const hour = response.submittedAt.getHours();
      responsesByHour[hour] = (responsesByHour[hour] || 0) + 1;
    }
  });

  // Save or update analytics
  const analytics = await prisma.surveyAnalytics.upsert({
    where: { surveyId },
    create: {
      surveyId,
      totalViews,
      totalResponses,
      completedResponses: completedResponses.length,
      partialResponses: partialResponses.length,
      averageCompletionTime,
      completionRate,
      dropoffRate,
      topDropoffQuestionId,
      responsesByDay,
      responsesByHour,
    },
    update: {
      totalViews,
      totalResponses,
      completedResponses: completedResponses.length,
      partialResponses: partialResponses.length,
      averageCompletionTime,
      completionRate,
      dropoffRate,
      topDropoffQuestionId,
      responsesByDay,
      responsesByHour,
      updatedAt: new Date(),
    },
  });

  return analytics;
}

/**
 * Get question analytics
 */
export async function getQuestionAnalytics(questionId: string) {
  const question = await prisma.surveyQuestion.findUnique({
    where: { id: questionId },
    include: {
      options: true,
      answers: {
        include: {
          option: true,
        },
      },
    },
  });

  if (!question) {
    throw new Error('Question not found');
  }

  const totalAnswers = question.answers.length;

  // For multiple choice/checkboxes
  if (
    question.questionType === 'MULTIPLE_CHOICE' ||
    question.questionType === 'CHECKBOXES' ||
    question.questionType === 'DROPDOWN'
  ) {
    const optionCounts: Record<string, number> = {};
    question.answers.forEach((answer) => {
      if (answer.optionId) {
        optionCounts[answer.optionId] = (optionCounts[answer.optionId] || 0) + 1;
      }
    });

    return {
      questionId: question.id,
      questionText: question.questionText,
      questionType: question.questionType,
      totalAnswers,
      optionBreakdown: question.options.map((option) => ({
        optionId: option.id,
        optionText: option.optionText,
        count: optionCounts[option.id] || 0,
        percentage: totalAnswers > 0 ? ((optionCounts[option.id] || 0) / totalAnswers) * 100 : 0,
      })),
    };
  }

  // For rating/scale questions
  if (question.questionType === 'RATING' || question.questionType === 'SCALE') {
    const ratings = question.answers
      .filter((a) => a.answerNumber !== null)
      .map((a) => a.answerNumber!);
    
    const average = ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : 0;

    return {
      questionId: question.id,
      questionText: question.questionText,
      questionType: question.questionType,
      totalAnswers,
      average,
      ratings,
    };
  }

  // For text questions
  if (
    question.questionType === 'SHORT_TEXT' ||
    question.questionType === 'LONG_TEXT'
  ) {
    return {
      questionId: question.id,
      questionText: question.questionText,
      questionType: question.questionType,
      totalAnswers,
      responses: question.answers.map((a) => a.answerText),
    };
  }

  return {
    questionId: question.id,
    questionText: question.questionText,
    questionType: question.questionType,
    totalAnswers,
  };
}

// ============================================================================
// ACCESS CONTROL
// ============================================================================

/**
 * Check if user can access survey
 */
export async function canAccessSurvey(
  surveyId: string,
  userId: string | null
): Promise<boolean> {
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
  });

  if (!survey) {
    return false;
  }

  // Survey must be published
  if (survey.status !== 'PUBLISHED') {
    return false;
  }

  // Check date range
  if (survey.startDate && new Date() < survey.startDate) {
    return false;
  }

  if (survey.endDate && new Date() > survey.endDate) {
    return false;
  }

  // Check access type
  if (survey.accessType === 'PUBLIC') {
    return true;
  }

  if (!userId) {
    return survey.allowAnonymous;
  }

  if (survey.accessType === 'PRIVATE') {
    return survey.allowedUserIds.includes(userId);
  }

  if (survey.accessType === 'CONNECTIONS_ONLY') {
    const connection = await prisma.connection.findFirst({
      where: {
        OR: [
          { fromUserId: survey.creatorId, toUserId: userId, status: 'ACCEPTED' },
          { fromUserId: userId, toUserId: survey.creatorId, status: 'ACCEPTED' },
        ],
      },
    });
    return !!connection;
  }

  if (survey.accessType === 'FOLLOWERS_ONLY') {
    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followeeId: {
          followerId: userId,
          followeeId: survey.creatorId,
        },
      },
    });
    return !!follow;
  }

  return false;
}

/**
 * Check if user can edit survey
 */
export async function canEditSurvey(
  surveyId: string,
  userId: string
): Promise<boolean> {
  const survey = await prisma.survey.findUnique({
    where: { id: surveyId },
  });

  if (!survey) {
    return false;
  }

  return survey.creatorId === userId;
}
