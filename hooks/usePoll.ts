/**
 * Poll Hooks
 * React hooks for poll operations
 */

'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { PollResults } from '@/lib/poll-service';

interface CreatePollInput {
  postId: string;
  question: string;
  options: string[];
  duration?: number;
}

/**
 * Create and manage polls
 */
export function useCreatePoll() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createPoll = useCallback(
    async (data: CreatePollInput) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/polls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create poll');
        }

        const result = await response.json();
        router.refresh();
        return result.poll;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to create poll';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  return { createPoll, loading, error };
}

/**
 * Fetch and manage a single poll
 */
export function usePoll(pollId: string) {
  const [poll, setPoll] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPoll = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/polls/${pollId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch poll');
      }

      const data = await response.json();
      setPoll(data.poll);
      return data.poll;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch poll';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  return { poll, fetchPoll, loading, error };
}

/**
 * Vote on a poll and get results
 */
export function useVotePoll(pollId: string) {
  const [results, setResults] = useState<PollResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const vote = useCallback(
    async (optionId: string) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/polls/${pollId}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ optionId }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to vote');
        }

        const data = await response.json();
        setResults(data.results);
        return data.results;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to vote';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [pollId]
  );

  const removeVote = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/polls/${pollId}/vote`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to remove vote');
      }

      const data = await response.json();
      setResults(data.results);
      return data.results;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove vote';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  return { results, vote, removeVote, loading, error };
}

/**
 * Fetch poll results
 */
export function usePollResults(pollId: string) {
  const [results, setResults] = useState<PollResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResults = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/polls/${pollId}/results`);

      if (!response.ok) {
        throw new Error('Failed to fetch results');
      }

      const data = await response.json();
      setResults(data.results);
      return data.results;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch results';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  return { results, fetchResults, loading, error };
}

/**
 * Delete a poll
 */
export function useDeletePoll(pollId: string) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deletePoll = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/polls/${pollId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete poll');
      }

      router.refresh();
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete poll';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [pollId, router]);

  return { deletePoll, loading, error };
}
