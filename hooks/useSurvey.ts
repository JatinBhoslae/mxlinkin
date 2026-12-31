/**
 * Survey Hooks
 * Custom React hooks for working with surveys
 */

'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { 
  Survey, 
  SurveyQuestion, 
  SurveyQuestionOption,
  SurveyQuestionType,
  SurveyAccessType,
} from '@prisma/client';

export interface CreateSurveyData {
  title: string;
  description?: string;
  coverImage?: string;
  accessType?: SurveyAccessType;
  allowAnonymous?: boolean;
  requireLogin?: boolean;
  maxResponses?: number;
  startDate?: string;
  endDate?: string;
  estimatedDuration?: number;
  enableBranching?: boolean;
  showProgressBar?: boolean;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  thankYouMessage?: string;
  redirectUrl?: string;
  notifyOnResponse?: boolean;
  tags?: string[];
}

export interface CreateQuestionData {
  questionType: SurveyQuestionType;
  questionText: string;
  description?: string;
  imageUrl?: string;
  order: number;
  isRequired?: boolean;
  enableOther?: boolean;
  minSelections?: number;
  maxSelections?: number;
  minValue?: number;
  maxValue?: number;
  options?: {
    optionText: string;
    order: number;
    imageUrl?: string;
  }[];
}

/**
 * Hook for creating and managing surveys
 */
export function useCreateSurvey() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSurvey = useCallback(async (data: CreateSurveyData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/surveys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create survey');
      }

      const result = await response.json();
      return result.survey;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateSurvey = useCallback(async (surveyId: string, data: Partial<CreateSurveyData>) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to update survey');
      }

      const result = await response.json();
      return result.survey;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteSurvey = useCallback(async (surveyId: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete survey');
      }

      router.push('/surveys');
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [router]);

  const publishSurvey = useCallback(async (surveyId: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      });

      if (!response.ok) {
        throw new Error('Failed to publish survey');
      }

      const result = await response.json();
      return result.survey;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    createSurvey,
    updateSurvey,
    deleteSurvey,
    publishSurvey,
    loading,
    error,
  };
}

/**
 * Hook for managing survey questions
 */
export function useSurveyQuestions(surveyId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addQuestion = useCallback(async (data: CreateQuestionData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to add question');
      }

      const result = await response.json();
      return result.question;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [surveyId]);

  return {
    addQuestion,
    loading,
    error,
  };
}

/**
 * Hook for taking surveys
 */
export function useTakeSurvey(surveyId: string) {
  const [responseId, setResponseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startSurvey = useCallback(async (isAnonymous: boolean = false) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAnonymous }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start survey');
      }

      const result = await response.json();
      setResponseId(result.response.id);
      return result.response;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [surveyId]);

  const submitAnswer = useCallback(async (
    questionId: string,
    answer: {
      optionId?: string;
      answerText?: string;
      answerNumber?: number;
      answerDate?: string;
      timeTaken?: number;
    }
  ) => {
    if (!responseId) {
      throw new Error('No active response');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/respond/${responseId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          ...answer,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit answer');
      }

      const result = await response.json();
      return result.answer;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [surveyId, responseId]);

  const completeSurvey = useCallback(async () => {
    if (!responseId) {
      throw new Error('No active response');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/respond/${responseId}/complete`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete survey');
      }

      const result = await response.json();
      return result.response;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [surveyId, responseId]);

  return {
    responseId,
    startSurvey,
    submitAnswer,
    completeSurvey,
    loading,
    error,
  };
}

/**
 * Hook for fetching survey analytics
 */
export function useSurveyAnalytics(surveyId: string) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/surveys/${surveyId}/analytics`);

      if (!response.ok) {
        throw new Error('Failed to fetch analytics');
      }

      const result = await response.json();
      setAnalytics(result);
      return result;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [surveyId]);

  return {
    analytics,
    fetchAnalytics,
    loading,
    error,
  };
}
