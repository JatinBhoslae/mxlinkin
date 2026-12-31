/**
 * Poll Card Component
 * Displays a poll with voting interface and results
 */

'use client';

import { useState, useEffect } from 'react';
import { useVotePoll, usePollResults } from '@/hooks/usePoll';
import type { PollResults } from '@/lib/poll-service';

interface PollCardProps {
  pollId: string;
  question: string;
  options: {
    id: string;
    text: string;
  }[];
  userVoteId?: string;
  totalVotes?: number;
  endsAt?: Date;
  isOpen?: boolean;
}

export function PollCard({
  pollId,
  question,
  options,
  userVoteId,
  totalVotes = 0,
  endsAt,
  isOpen = true,
}: PollCardProps) {
  const { results, vote, removeVote, loading: voteLoading } = useVotePoll(pollId);
  const { fetchResults } = usePollResults(pollId);
  const [selectedOption, setSelectedOption] = useState<string | null>(userVoteId || null);
  const [showResults, setShowResults] = useState(!isOpen);

  useEffect(() => {
    if (results) {
      setSelectedOption(results.userVote?.optionId || null);
    }
  }, [results]);

  const handleVote = async (optionId: string) => {
    if (selectedOption === optionId) {
      // Remove vote if clicking same option
      try {
        await removeVote();
        setSelectedOption(null);
      } catch (error) {
        console.error('Error removing vote:', error);
      }
    } else {
      // Vote for new option
      try {
        await vote(optionId);
        setSelectedOption(optionId);
        setShowResults(true);
      } catch (error) {
        console.error('Error voting:', error);
      }
    }
  };

  const displayResults = results || {
    question,
    totalVotes,
    options: options.map((opt) => ({
      id: opt.id,
      text: opt.text,
      voteCount: 0,
      percentage: 0,
    })),
    isOpen,
    endsAt,
  };

  const timeRemaining = endsAt
    ? new Date(endsAt).getTime() - new Date().getTime()
    : null;

  const isExpired = timeRemaining ? timeRemaining < 0 : false;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4">
      {/* Poll Question */}
      <p className="font-semibold text-gray-900 dark:text-white mb-4">{question}</p>

      {/* Poll Options */}
      <div className="space-y-2">
        {displayResults.options.map((option) => {
          const isSelected = selectedOption === option.id;
          const percentage = displayResults.totalVotes > 0 ? option.percentage : 0;

          return (
            <button
              key={option.id}
              onClick={() => !isExpired && isOpen && handleVote(option.id)}
              disabled={isExpired || !isOpen || voteLoading}
              className={`w-full relative overflow-hidden rounded-lg p-3 text-left transition-all ${
                isSelected
                  ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
              } ${(isExpired || !isOpen) && 'opacity-75 cursor-not-allowed'}`}
            >
              {/* Background percentage indicator */}
              <div
                className={`absolute inset-0 ${
                  isSelected ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-200 dark:bg-gray-700'
                } transition-all`}
                style={{ width: `${percentage}%` }}
              />

              {/* Content */}
              <div className="relative flex items-center justify-between">
                <span
                  className={`font-medium ${
                    isSelected
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {option.text}
                </span>
                <span
                  className={`text-sm font-semibold ${
                    isSelected
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {percentage.toFixed(0)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Vote Count & Status */}
      <div className="flex items-center justify-between mt-4 text-sm text-gray-600 dark:text-gray-400">
        <span>{displayResults.totalVotes} vote{displayResults.totalVotes !== 1 ? 's' : ''}</span>
        {!isOpen && <span className="text-red-600 dark:text-red-400 font-medium">Poll closed</span>}
        {isExpired && <span className="text-red-600 dark:text-red-400 font-medium">Expired</span>}
        {displayResults.endsAt && !isExpired && (
          <span className="text-blue-600 dark:text-blue-400">
            {timeRemaining && timeRemaining > 0
              ? `${Math.floor(timeRemaining / (1000 * 60 * 60))}h remaining`
              : 'Closing soon'}
          </span>
        )}
      </div>

      {/* Show Results Toggle */}
      {isOpen && !isExpired && (
        <button
          onClick={() => setShowResults(!showResults)}
          className="mt-3 text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          {showResults ? 'Hide' : 'Show'} results
        </button>
      )}
    </div>
  );
}
