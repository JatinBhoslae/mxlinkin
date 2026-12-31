/**
 * Trending Polls Page
 * /polls/trending
 */

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PollCard } from '@/components/PollCard';
import type { PollResults } from '@/lib/poll-service';

interface TrendingPoll {
  id: string;
  postId: string;
  question: string;
  endsAt?: Date;
  createdAt: Date;
  options: Array<{
    id: string;
    optionText: string;
    voteCount: number;
  }>;
  votes: Array<{
    userId: string;
    optionId: string;
  }>;
  post: {
    author: {
      id: string;
      name: string;
      profile?: {
        photoUrl?: string;
        headline?: string;
      };
    };
  };
}

export default function TrendingPollsPage() {
  const [polls, setPolls] = useState<TrendingPoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTrendingPolls = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/polls?limit=20');

        if (!response.ok) {
          throw new Error('Failed to fetch trending polls');
        }

        const data = await response.json();
        setPolls(data.polls || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch polls';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchTrendingPolls();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Trending Polls</h1>
        <p className="text-gray-600 dark:text-gray-400">See what people are voting on</p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
          <p className="text-red-800 dark:text-red-200">{error}</p>
        </div>
      )}

      {polls.length === 0 ? (
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-8 text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">No trending polls yet</p>
          <Link
            href="/"
            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            Create one →
          </Link>
        </div>
      ) : (
        <div className="space-y-4 max-w-2xl">
          {polls.map((poll) => (
            <div
              key={poll.id}
              className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
            >
              {/* Author Info */}
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                {poll.post.author.profile?.photoUrl && (
                  <img
                    src={poll.post.author.profile.photoUrl}
                    alt={poll.post.author.name}
                    className="w-10 h-10 rounded-full"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {poll.post.author.name}
                  </p>
                  {poll.post.author.profile?.headline && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                      {poll.post.author.profile.headline}
                    </p>
                  )}
                </div>
              </div>

              {/* Poll */}
              <PollCard
                pollId={poll.id}
                question={poll.question}
                options={poll.options.map((opt) => ({
                  id: opt.id,
                  text: opt.optionText,
                }))}
                totalVotes={poll.votes.length}
                endsAt={poll.endsAt}
                isOpen={!poll.endsAt || new Date(poll.endsAt) > new Date()}
              />

              {/* Posted Time */}
              <p className="text-xs text-gray-500 dark:text-gray-500 mt-3">
                Posted {new Date(poll.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
