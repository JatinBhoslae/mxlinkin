import { prisma } from './prisma';
import { Badge, BadgeType, UserBadge } from '@prisma/client';

const DEFAULT_BADGES: { name: string; description: string; badgeType: BadgeType }[] = [
  {
    name: 'Profile Verified',
    description: 'Email and identity verified',
    badgeType: 'VERIFICATION'
  },
  {
    name: 'Email Verified',
    description: 'Email address verified',
    badgeType: 'VERIFICATION'
  },
  {
    name: 'Phone Verified',
    description: 'Phone number verified',
    badgeType: 'VERIFICATION'
  },
  {
    name: 'Top Connector',
    description: 'Over 500 connections',
    badgeType: 'ACHIEVEMENT'
  },
  {
    name: 'Content Creator',
    description: 'Posted 50+ times',
    badgeType: 'ACHIEVEMENT'
  },
  {
    name: 'Course Enthusiast',
    description: 'Completed 5+ courses',
    badgeType: 'ACHIEVEMENT'
  },
  {
    name: 'Community Champion',
    description: '1000+ helpful reactions received',
    badgeType: 'SOCIAL_PROOF'
  },
  {
    name: 'Skill Master',
    description: '10+ skills endorsed',
    badgeType: 'EXPERTISE'
  },
  {
    name: 'Recommendation Champion',
    description: '10+ recommendations received',
    badgeType: 'SOCIAL_PROOF'
  },
  {
    name: 'Early Adopter',
    description: 'User since 2024',
    badgeType: 'MILESTONE'
  }
];

export async function initializeBadges() {
  for (const badge of DEFAULT_BADGES) {
    const existingBadge = await prisma.badge.findUnique({
      where: { name: badge.name }
    });

    if (!existingBadge) {
      await prisma.badge.create({
        data: badge
      });
    }
  }
}

export async function awardBadgeToUser(
  userId: string,
  badgeName: string,
  awardedBy?: string,
  reason?: string
): Promise<UserBadge | null> {
  const badge = await prisma.badge.findUnique({
    where: { name: badgeName }
  });

  if (!badge) {
    return null;
  }

  // Check if user already has this badge
  const existingBadge = await prisma.userBadge.findUnique({
    where: {
      userId_badgeId: {
        userId,
        badgeId: badge.id
      }
    }
  });

  if (existingBadge) {
    return existingBadge;
  }

  return await prisma.userBadge.create({
    data: {
      userId,
      badgeId: badge.id,
      awardedBy,
      reason
    }
  });
}

export async function revokeBadgeFromUser(
  userId: string,
  badgeName: string
): Promise<boolean> {
  const badge = await prisma.badge.findUnique({
    where: { name: badgeName }
  });

  if (!badge) {
    return false;
  }

  const result = await prisma.userBadge.deleteMany({
    where: {
      userId,
      badgeId: badge.id
    }
  });

  return result.count > 0;
}

export async function getUserBadges(userId: string) {
  return await prisma.userBadge.findMany({
    where: { userId },
    include: { badge: true },
    orderBy: { awardedAt: 'desc' }
  });
}

export async function getBadgesByType(badgeType: BadgeType) {
  return await prisma.badge.findMany({
    where: {
      badgeType,
      isActive: true
    },
    orderBy: { name: 'asc' }
  });
}

export async function checkAndAwardAutomaticBadges(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      connections: true,
      posts: true,
      courseEnrollments: {
        where: { completedAt: { not: null } }
      },
      skillEndorsements: true,
      recommendationsReceived: true,
      reactions: true
    }
  });

  if (!user) return;

  const connectionCount = user.connections?.length || 0;
  const postCount = user.posts?.length || 0;
  const completedCourses = user.courseEnrollments?.length || 0;
  const skillEndorsements = user.skillEndorsements?.length || 0;
  const recommendations = user.recommendationsReceived?.length || 0;
  const reactions = user.reactions?.length || 0;

  // Award badges based on achievements
  if (connectionCount >= 500) {
    await awardBadgeToUser(userId, 'Top Connector', 'system', 'Achieved 500+ connections');
  }

  if (postCount >= 50) {
    await awardBadgeToUser(userId, 'Content Creator', 'system', 'Posted 50+ times');
  }

  if (completedCourses >= 5) {
    await awardBadgeToUser(userId, 'Course Enthusiast', 'system', 'Completed 5+ courses');
  }

  if (reactions >= 1000) {
    await awardBadgeToUser(userId, 'Community Champion', 'system', '1000+ helpful reactions');
  }

  if (skillEndorsements >= 10) {
    await awardBadgeToUser(userId, 'Skill Master', 'system', '10+ skill endorsements');
  }

  if (recommendations >= 10) {
    await awardBadgeToUser(userId, 'Recommendation Champion', 'system', '10+ recommendations');
  }
}

export async function getAllBadges() {
  return await prisma.badge.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  });
}

export async function createCustomBadge(
  name: string,
  description: string,
  badgeType: BadgeType,
  iconUrl?: string,
  iconColor?: string,
  requirements?: Record<string, unknown>
): Promise<Badge> {
  return await prisma.badge.create({
    data: {
      name,
      description,
      badgeType,
      iconUrl,
      iconColor,
      requirements: requirements ? JSON.stringify(requirements) : undefined
    }
  });
}
