/**
 * Poll Service
 * Business logic for poll operations: CRUD, voting, results, analytics
 */

import { prisma } from '@/lib/db';
import type { Poll, PollOption, PollVote } from '@prisma/client';

export interface CreatePollData {
  postId: string;
  question: string;
  options: string[];
  duration?: number; // in minutes
}

export interface PollWithOptions extends Poll {
  options: (PollOption & {
    votes: PollVote[];
  })[];
  votes: PollVote[];
}

export interface PollResults {
  id: string;
  question: string;
  totalVotes: number;
  options: {
    id: string;
    text: string;
    voteCount: number;
    percentage: number;
  }[];
  userVote?: {
    optionId: string;
    optionText: string;
  };
  endsAt: Date | null | undefined;
  isOpen: boolean;
}

/**
 * Create a new poll
 */
export async function createPoll(data: CreatePollData): Promise<PollWithOptions> {
  // Validate options
  if (!data.options || data.options.length < 2) {
    throw new Error('Poll must have at least 2 options');
  }

  if (data.options.length > 10) {
    throw new Error('Poll can have at most 10 options');
  }

  // Check if post already has a poll
  const existingPoll = await prisma.poll.findUnique({
    where: { postId: data.postId },
  });

  if (existingPoll) {
    throw new Error('Post already has a poll');
  }

  const endsAt = data.duration
    ? new Date(Date.now() + data.duration * 60 * 1000)
    : undefined;

  const poll = await prisma.poll.create({
    data: {
      postId: data.postId,
      question: data.question,
      duration: data.duration,
      endsAt,
      options: {
        create: data.options.map((optionText) => ({
          optionText,
        })),
      },
    },
    include: {
      options: {
        include: {
          votes: true,
        },
      },
      votes: true,
    },
  });

  return poll;
}

/**
 * Get poll by ID with all details
 */
export async function getPollById(
  pollId: string,
  userId?: string
): Promise<PollWithOptions | null> {
  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: {
      options: {
        include: {
          votes: true,
        },
      },
      votes: true,
    },
  });

  return poll;
}

/**
 * Get poll by post ID
 */
export async function getPollByPostId(
  postId: string,
  userId?: string
): Promise<PollWithOptions | null> {
  const poll = await prisma.poll.findUnique({
    where: { postId },
    include: {
      options: {
        include: {
          votes: true,
        },
      },
      votes: true,
    },
  });

  return poll;
}

/**
 * Submit a vote on a poll
 */
export async function votePoll(
  pollId: string,
  optionId: string,
  userId: string
): Promise<PollVote> {
  // Verify poll and option exist
  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: {
      options: true,
    },
  });

  if (!poll) {
    throw new Error('Poll not found');
  }

  // Check if poll is still open
  if (poll.endsAt && new Date(poll.endsAt) < new Date()) {
    throw new Error('Poll has ended');
  }

  const option = poll.options.find((opt) => opt.id === optionId);
  if (!option) {
    throw new Error('Option not found');
  }

  // Check if user already voted
  const existingVote = await prisma.pollVote.findUnique({
    where: {
      pollId_userId: {
        pollId,
        userId,
      },
    },
  });

  if (existingVote) {
    // Update vote if user is changing their vote
    const updatedVote = await prisma.pollVote.update({
      where: { id: existingVote.id },
      data: {
        optionId,
      },
    });

    // Update vote counts
    if (existingVote.optionId !== optionId) {
      await prisma.pollOption.update({
        where: { id: existingVote.optionId },
        data: {
          voteCount: {
            decrement: 1,
          },
        },
      });

      await prisma.pollOption.update({
        where: { id: optionId },
        data: {
          voteCount: {
            increment: 1,
          },
        },
      });
    }

    return updatedVote;
  }

  // Create new vote
  const vote = await prisma.pollVote.create({
    data: {
      pollId,
      optionId,
      userId,
    },
  });

  // Increment vote count
  await prisma.pollOption.update({
    where: { id: optionId },
    data: {
      voteCount: {
        increment: 1,
      },
    },
  });

  return vote;
}

/**
 * Get poll results
 */
export async function getPollResults(
  pollId: string,
  userId?: string
): Promise<PollResults> {
  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: {
      options: {
        include: {
          votes: true,
        },
      },
      votes: true,
    },
  });

  if (!poll) {
    throw new Error('Poll not found');
  }

  const totalVotes = poll.votes.length;
  const isOpen = !poll.endsAt || new Date(poll.endsAt) > new Date();

  const userVote = userId ? poll.votes.find((v) => v.userId === userId) : undefined;

  return {
    id: poll.id,
    question: poll.question,
    totalVotes,
    options: poll.options.map((option) => ({
      id: option.id,
      text: option.optionText,
      voteCount: option.voteCount,
      percentage: totalVotes > 0 ? (option.voteCount / totalVotes) * 100 : 0,
    })),
    userVote: userVote
      ? {
          optionId: userVote.optionId,
          optionText:
            poll.options.find((opt) => opt.id === userVote.optionId)?.optionText || '',
        }
      : undefined,
    endsAt: poll.endsAt,
    isOpen,
  };
}

/**
 * Remove a vote from a poll
 */
export async function removeVote(pollId: string, userId: string): Promise<void> {
  const vote = await prisma.pollVote.findUnique({
    where: {
      pollId_userId: {
        pollId,
        userId,
      },
    },
  });

  if (!vote) {
    throw new Error('Vote not found');
  }

  // Decrement vote count
  await prisma.pollOption.update({
    where: { id: vote.optionId },
    data: {
      voteCount: {
        decrement: 1,
      },
    },
  });

  // Delete vote
  await prisma.pollVote.delete({
    where: { id: vote.id },
  });
}

/**
 * Delete a poll
 */
export async function deletePoll(pollId: string): Promise<void> {
  // Delete all votes first (cascade should handle this, but being explicit)
  await prisma.pollVote.deleteMany({
    where: { pollId },
  });

  // Delete all options
  await prisma.pollOption.deleteMany({
    where: { pollId },
  });

  // Delete poll
  await prisma.poll.delete({
    where: { id: pollId },
  });
}

/**
 * Update poll end time
 */
export async function updatePollEndTime(
  pollId: string,
  endsAt: Date
): Promise<Poll> {
  return prisma.poll.update({
    where: { id: pollId },
    data: { endsAt },
  });
}

/**
 * Check if user has voted on a poll
 */
export async function hasUserVoted(pollId: string, userId: string): Promise<boolean> {
  const vote = await prisma.pollVote.findUnique({
    where: {
      pollId_userId: {
        pollId,
        userId,
      },
    },
  });

  return !!vote;
}

/**
 * Get trending polls
 */
export async function getTrendingPolls(limit: number = 10): Promise<any[]> {
  const polls = await prisma.poll.findMany({
    where: {
      endsAt: {
        gt: new Date(),
      },
    },
    include: {
      options: {
        include: {
          votes: true,
        },
      },
      votes: true,
      post: {
        include: {
          author: {
            include: {
              profile: true,
            },
          },
        },
      },
    },
    orderBy: {
      votes: {
        _count: 'desc',
      },
    },
    take: limit,
  });

  return polls;
}
