/**
 * Poll Results Component
 * Displays comprehensive poll results and analytics
 */

'use client';

import { useEffect } from 'react';
import { usePollResults } from '@/hooks/usePoll';

interface PollResultsProps {
  pollId: string;
  className?: string;
}

export function PollResults({ pollId, className = '' }: PollResultsProps) {
  const { results, fetchResults, loading } = usePollResults(pollId);

  useEffect(() => {
    fetchResults();
  }, [pollId, fetchResults]);

  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded" />
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6" />
        </div>
      </div>
    );
  }

  if (!results) {
    return null;
  }

  return (
    <div className={`bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">{results.question}</h3>

        {/* Options with bars */}
        <div className="space-y-3">
          {results.options.map((option) => (
            <div key={option.id}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {option.text}
                </span>
                <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">
                  {option.percentage.toFixed(1)}%
                  <span className="text-gray-500 dark:text-gray-500 ml-1">
                    ({option.voteCount})
                  </span>
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${option.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Poll Info */}
        <div className="mt-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <p className="font-medium">
            {results.totalVotes} vote{results.totalVotes !== 1 ? 's' : ''}
          </p>

          {results.userVote && (
            <p className="text-blue-600 dark:text-blue-400">
              Your vote: <span className="font-medium">{results.userVote.optionText}</span>
            </p>
          )}

          {results.endsAt && (
            <p>
              {results.isOpen
                ? `Ends ${new Date(results.endsAt).toLocaleDateString()}`
                : 'Poll closed'}
            </p>
          )}

          {!results.isOpen && <p className="text-red-600 dark:text-red-400 font-medium">Poll is closed</p>}
        </div>
      </div>
    </div>
  );
}
