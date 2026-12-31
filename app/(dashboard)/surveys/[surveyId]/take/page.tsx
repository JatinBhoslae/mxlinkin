/**
 * Survey Participation Page
 * /surveys/[surveyId]/take
 */

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTakeSurvey } from '@/hooks/useSurvey';
import type { Survey, SurveyQuestion, SurveyQuestionOption } from '@prisma/client';

export default function TakeSurveyPage() {
  const params = useParams();
  const router = useRouter();
  const surveyId = params?.surveyId as string;

  const { responseId, startSurvey, submitAnswer, completeSurvey, loading } = useTakeSurvey(surveyId);

  const [survey, setSurvey] = useState<any | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    fetchSurvey();
  }, [surveyId]);

  const fetchSurvey = async () => {
    try {
      const response = await fetch(`/api/surveys/${surveyId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch survey');
      }
      const data = await response.json();
      setSurvey(data.survey);
      
      // Start survey response
      await startSurvey(false);
    } catch (error) {
      console.error('Error fetching survey:', error);
      alert('Failed to load survey');
    }
  };

  if (!survey || !responseId) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading survey...</p>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold mb-4">Survey Completed!</h1>
          <p className="text-gray-600 mb-8">
            {survey.thankYouMessage || 'Thank you for completing this survey!'}
          </p>
          <button
            onClick={() => router.push('/feed')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Feed
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = survey.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / survey.questions.length) * 100;

  const handleAnswer = (answer: any) => {
    setAnswers({
      ...answers,
      [currentQuestion.id]: answer,
    });
  };

  const handleNext = async () => {
    const answer = answers[currentQuestion.id];

    // Validate required questions
    if (currentQuestion.isRequired && !answer) {
      alert('This question is required');
      return;
    }

    // Submit answer to backend
    const timeTaken = Math.floor((Date.now() - questionStartTime) / 1000);

    try {
      await submitAnswer(currentQuestion.id, {
        ...answer,
        timeTaken,
      });

      // Move to next question or complete survey
      if (currentQuestionIndex < survey.questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        setQuestionStartTime(Date.now());
      } else {
        await completeSurvey();
        setCompleted(true);
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      alert('Failed to submit answer');
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setQuestionStartTime(Date.now());
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">{survey.title}</h1>
        {survey.description && (
          <p className="text-gray-600">{survey.description}</p>
        )}
      </div>

      {/* Progress Bar */}
      {survey.showProgressBar && (
        <div className="mb-8">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Question {currentQuestionIndex + 1} of {survey.questions.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Question Card */}
      <div className="bg-white rounded-lg shadow p-8 mb-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-2">
            {currentQuestion.questionText}
            {currentQuestion.isRequired && <span className="text-red-500 ml-1">*</span>}
          </h2>
          {currentQuestion.description && (
            <p className="text-gray-600 text-sm">{currentQuestion.description}</p>
          )}
        </div>

        <QuestionInput
          question={currentQuestion}
          value={answers[currentQuestion.id]}
          onChange={handleAnswer}
        />
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between">
        <button
          onClick={handlePrevious}
          disabled={currentQuestionIndex === 0}
          className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <button
          onClick={handleNext}
          disabled={loading}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Submitting...' : currentQuestionIndex === survey.questions.length - 1 ? 'Submit' : 'Next'}
        </button>
      </div>
    </div>
  );
}

// Question Input Component
function QuestionInput({
  question,
  value,
  onChange,
}: {
  question: any;
  value: any;
  onChange: (answer: any) => void;
}) {
  const { questionType, options } = question;

  switch (questionType) {
    case 'MULTIPLE_CHOICE':
    case 'YES_NO':
      return (
        <div className="space-y-3">
          {options.map((option: any) => (
            <label
              key={option.id}
              className="flex items-center p-4 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="radio"
                name="answer"
                checked={value?.optionId === option.id}
                onChange={() => onChange({ optionId: option.id })}
                className="mr-3"
              />
              <span>{option.optionText}</span>
            </label>
          ))}
        </div>
      );

    case 'CHECKBOXES':
      return (
        <div className="space-y-3">
          {options.map((option: any) => (
            <label
              key={option.id}
              className="flex items-center p-4 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={value?.optionIds?.includes(option.id) || false}
                onChange={(e) => {
                  const currentIds = value?.optionIds || [];
                  const newIds = e.target.checked
                    ? [...currentIds, option.id]
                    : currentIds.filter((id: string) => id !== option.id);
                  onChange({ optionIds: newIds });
                }}
                className="mr-3"
              />
              <span>{option.optionText}</span>
            </label>
          ))}
        </div>
      );

    case 'DROPDOWN':
      return (
        <select
          value={value?.optionId || ''}
          onChange={(e) => onChange({ optionId: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-4 py-3"
        >
          <option value="">Select an option...</option>
          {options.map((option: any) => (
            <option key={option.id} value={option.id}>
              {option.optionText}
            </option>
          ))}
        </select>
      );

    case 'SHORT_TEXT':
    case 'EMAIL':
      return (
        <input
          type={questionType === 'EMAIL' ? 'email' : 'text'}
          value={value?.answerText || ''}
          onChange={(e) => onChange({ answerText: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-4 py-3"
          placeholder="Your answer..."
        />
      );

    case 'LONG_TEXT':
      return (
        <textarea
          value={value?.answerText || ''}
          onChange={(e) => onChange({ answerText: e.target.value })}
          rows={6}
          className="w-full border border-gray-300 rounded-lg px-4 py-3"
          placeholder="Your answer..."
        />
      );

    case 'NUMBER':
      return (
        <input
          type="number"
          value={value?.answerNumber || ''}
          onChange={(e) => onChange({ answerNumber: parseFloat(e.target.value) })}
          className="w-full border border-gray-300 rounded-lg px-4 py-3"
          placeholder="Enter a number..."
        />
      );

    case 'RATING':
      return (
        <div className="flex space-x-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => onChange({ answerNumber: star })}
              className="text-3xl focus:outline-none"
            >
              {value?.answerNumber >= star ? '⭐' : '☆'}
            </button>
          ))}
        </div>
      );

    case 'SCALE':
      return (
        <div>
          <input
            type="range"
            min="1"
            max="10"
            value={value?.answerNumber || 5}
            onChange={(e) => onChange({ answerNumber: parseInt(e.target.value) })}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-600 mt-2">
            <span>1</span>
            <span className="font-semibold">{value?.answerNumber || 5}</span>
            <span>10</span>
          </div>
        </div>
      );

    case 'DATE':
      return (
        <input
          type="date"
          value={value?.answerDate || ''}
          onChange={(e) => onChange({ answerDate: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-4 py-3"
        />
      );

    default:
      return <p className="text-gray-500">Unsupported question type</p>;
  }
}
