/**
 * Survey Analytics Dashboard
 * /surveys/[surveyId]/analytics
 */

'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useSurveyAnalytics } from '@/hooks/useSurvey';

export default function SurveyAnalyticsPage() {
  const params = useParams();
  const surveyId = params?.surveyId as string;

  const { analytics, fetchAnalytics, loading } = useSurveyAnalytics(surveyId);
  const [responses, setResponses] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'questions' | 'responses'>('overview');

  useEffect(() => {
    loadAnalytics();
    loadResponses();
  }, [surveyId]);

  const loadAnalytics = async () => {
    try {
      await fetchAnalytics();
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const loadResponses = async () => {
    try {
      const response = await fetch(`/api/surveys/${surveyId}/responses`);
      if (!response.ok) {
        throw new Error('Failed to fetch responses');
      }
      const data = await response.json();
      setResponses(data.responses || []);
    } catch (error) {
      console.error('Error loading responses:', error);
    }
  };

  if (loading || !analytics) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">{analytics.survey.title}</h1>
        <div className="flex items-center space-x-4 text-gray-600">
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
            {analytics.survey.status}
          </span>
          {analytics.survey.publishedAt && (
            <span>Published {new Date(analytics.survey.publishedAt).toLocaleDateString()}</span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <div className="flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-4 px-2 ${
              activeTab === 'overview'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`pb-4 px-2 ${
              activeTab === 'questions'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Questions
          </button>
          <button
            onClick={() => setActiveTab('responses')}
            className={`pb-4 px-2 ${
              activeTab === 'responses'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Responses ({responses.length})
          </button>
        </div>
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <OverviewTab analytics={analytics.analytics} survey={analytics.survey} />
      )}
      {activeTab === 'questions' && (
        <QuestionsTab questionAnalytics={analytics.questionAnalytics} />
      )}
      {activeTab === 'responses' && (
        <ResponsesTab responses={responses} />
      )}
    </div>
  );
}

// Overview Tab Component
function OverviewTab({ analytics, survey }: { analytics: any; survey: any }) {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-6">
        <MetricCard
          title="Total Views"
          value={analytics.totalViews}
          icon="👁️"
        />
        <MetricCard
          title="Total Responses"
          value={analytics.totalResponses}
          subtitle={`${analytics.completedResponses} completed`}
          icon="📝"
        />
        <MetricCard
          title="Completion Rate"
          value={`${analytics.completionRate.toFixed(1)}%`}
          icon="✅"
        />
        <MetricCard
          title="Avg. Time"
          value={analytics.averageCompletionTime ? `${Math.floor(analytics.averageCompletionTime / 60)}m` : 'N/A'}
          subtitle={analytics.averageCompletionTime ? `${analytics.averageCompletionTime % 60}s` : ''}
          icon="⏱️"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Responses Over Time</h3>
          <ResponsesChart data={analytics.responsesByDay} />
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Response Status</h3>
          <StatusBreakdown analytics={analytics} />
        </div>
      </div>
    </div>
  );
}

// Questions Tab Component
function QuestionsTab({ questionAnalytics }: { questionAnalytics: any[] }) {
  return (
    <div className="space-y-6">
      {questionAnalytics.map((qa, index) => (
        <div key={qa.questionId} className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-2">
            Question {index + 1}: {qa.questionText}
          </h3>
          <p className="text-sm text-gray-600 mb-4">{qa.totalAnswers} responses</p>

          {qa.optionBreakdown && (
            <div className="space-y-3">
              {qa.optionBreakdown.map((option: any) => (
                <div key={option.optionId}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{option.optionText}</span>
                    <span className="font-semibold">
                      {option.count} ({option.percentage.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${option.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {qa.average !== undefined && (
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">Average Rating</p>
              <p className="text-3xl font-bold text-blue-600">{qa.average.toFixed(1)}</p>
            </div>
          )}

          {qa.responses && (
            <div className="mt-4 space-y-2 max-h-60 overflow-y-auto">
              {qa.responses.slice(0, 10).map((response: string, i: number) => (
                <div key={i} className="p-3 bg-gray-50 rounded-lg text-sm">
                  {response}
                </div>
              ))}
              {qa.responses.length > 10 && (
                <p className="text-sm text-gray-500 text-center">
                  +{qa.responses.length - 10} more responses
                </p>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Responses Tab Component
function ResponsesTab({ responses }: { responses: any[] }) {
  const completedResponses = responses.filter((r) => r.status === 'COMPLETED');

  return (
    <div className="space-y-4">
      {completedResponses.map((response) => (
        <div key={response.id} className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              {response.user ? (
                <div className="flex items-center space-x-2">
                  <img
                    src={response.user.image || '/default-avatar.png'}
                    alt={response.user.name}
                    className="w-8 h-8 rounded-full"
                  />
                  <span className="font-medium">{response.user.name}</span>
                </div>
              ) : (
                <span className="text-gray-500">Anonymous</span>
              )}
            </div>
            <div className="text-sm text-gray-600">
              <p>{new Date(response.submittedAt).toLocaleString()}</p>
              {response.completionTime && (
                <p>Completed in {Math.floor(response.completionTime / 60)}m {response.completionTime % 60}s</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {response.answers.map((answer: any, index: number) => (
              <div key={answer.id} className="border-t pt-3">
                <p className="text-sm font-medium text-gray-700 mb-1">
                  {answer.question.questionText}
                </p>
                <p className="text-sm text-gray-900">
                  {answer.option?.optionText || 
                   answer.answerText || 
                   answer.answerNumber || 
                   answer.answerDate ||
                   'No answer'}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}

      {completedResponses.length === 0 && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-500">No completed responses yet</p>
        </div>
      )}
    </div>
  );
}

// Metric Card Component
function MetricCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-start mb-2">
        <p className="text-sm text-gray-600">{title}</p>
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}

// Responses Chart Component
function ResponsesChart({ data }: { data: any }) {
  if (!data || Object.keys(data).length === 0) {
    return <p className="text-gray-500 text-center py-8">No data available</p>;
  }

  const dates = Object.keys(data).sort();
  const maxValue = Math.max(...Object.values(data) as number[]);

  return (
    <div className="space-y-2">
      {dates.slice(-7).map((date) => (
        <div key={date} className="flex items-center space-x-2">
          <span className="text-xs text-gray-600 w-20">{new Date(date).toLocaleDateString()}</span>
          <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
            <div
              className="bg-blue-600 h-6 rounded-full flex items-center justify-end pr-2"
              style={{ width: `${(data[date] / maxValue) * 100}%` }}
            >
              <span className="text-xs text-white font-semibold">{data[date]}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Status Breakdown Component
function StatusBreakdown({ analytics }: { analytics: any }) {
  const total = analytics.totalResponses;
  const completed = analytics.completedResponses;
  const partial = analytics.partialResponses;

  if (total === 0) {
    return <p className="text-gray-500 text-center py-8">No responses yet</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex justify-between text-sm mb-1">
          <span>Completed</span>
          <span className="font-semibold">{completed} ({((completed / total) * 100).toFixed(1)}%)</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className="bg-green-500 h-4 rounded-full"
            style={{ width: `${(completed / total) * 100}%` }}
          />
        </div>
      </div>

      <div>
        <div className="flex justify-between text-sm mb-1">
          <span>Partial / In Progress</span>
          <span className="font-semibold">{partial} ({((partial / total) * 100).toFixed(1)}%)</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className="bg-yellow-500 h-4 rounded-full"
            style={{ width: `${(partial / total) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
