import { prisma } from './prisma';
import { Follow } from '@prisma/client';

export async function followUser(followerId: string, followeeId: string): Promise<Follow | null> {
  // Prevent self-following
  if (followerId === followeeId) {
    return null;
  }

  // Check if already following
  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followeeId: {
        followerId,
        followeeId
      }
    }
  });

  if (existing) {
    return existing;
  }

  // Create follow relationship
  return await prisma.follow.create({
    data: {
      followerId,
      followeeId
    }
  });
}

export async function unfollowUser(followerId: string, followeeId: string): Promise<boolean> {
  const result = await prisma.follow.deleteMany({
    where: {
      followerId,
      followeeId
    }
  });

  return result.count > 0;
}

export async function isFollowing(followerId: string, followeeId: string): Promise<boolean> {
  const follow = await prisma.follow.findUnique({
    where: {
      followerId_followeeId: {
        followerId,
        followeeId
      }
    }
  });

  return !!follow;
}

export async function getFollowers(userId: string, limit: number = 100, offset: number = 0) {
  const [followers, totalCount] = await Promise.all([
    prisma.follow.findMany({
      where: { followeeId: userId },
      include: {
        follower: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: {
              select: {
                headline: true,
                bio: true,
                location: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    }),
    prisma.follow.count({
      where: { followeeId: userId }
    })
  ]);

  return {
    followers: followers.map(f => ({
      id: f.follower.id,
      name: f.follower.name,
      image: f.follower.image,
      headline: f.follower.profile?.headline,
      bio: f.follower.profile?.bio,
      location: f.follower.profile?.location,
      followedAt: f.createdAt
    })),
    total: totalCount
  };
}

export async function getFollowing(userId: string, limit: number = 100, offset: number = 0) {
  const [following, totalCount] = await Promise.all([
    prisma.follow.findMany({
      where: { followerId: userId },
      include: {
        followee: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: {
              select: {
                headline: true,
                bio: true,
                location: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    }),
    prisma.follow.count({
      where: { followerId: userId }
    })
  ]);

  return {
    following: following.map(f => ({
      id: f.followee.id,
      name: f.followee.name,
      image: f.followee.image,
      headline: f.followee.profile?.headline,
      bio: f.followee.profile?.bio,
      location: f.followee.profile?.location,
      followedAt: f.createdAt
    })),
    total: totalCount
  };
}

export async function getFollowStats(userId: string) {
  const [followersCount, followingCount] = await Promise.all([
    prisma.follow.count({
      where: { followeeId: userId }
    }),
    prisma.follow.count({
      where: { followerId: userId }
    })
  ]);

  return {
    followersCount,
    followingCount
  };
}

export async function getFollowingHashtags(userId: string, limit: number = 50, offset: number = 0) {
  const [hashtags, totalCount] = await Promise.all([
    prisma.hashtagFollow.findMany({
      where: { userId },
      include: {
        hashtag: {
          select: {
            id: true,
            name: true,
            usageCount: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    }),
    prisma.hashtagFollow.count({
      where: { userId }
    })
  ]);

  return {
    hashtags: hashtags.map(h => ({
      id: h.hashtag.id,
      name: h.hashtag.name,
      usageCount: h.hashtag.usageCount,
      followedAt: h.createdAt
    })),
    total: totalCount
  };
}

export async function followHashtag(userId: string, hashtagName: string) {
  // Normalize hashtag name
  const normalizedName = hashtagName.toLowerCase().replace(/^#/, '');

  // Find or create hashtag
  let hashtag = await prisma.hashtag.findUnique({
    where: { name: normalizedName }
  });

  if (!hashtag) {
    hashtag = await prisma.hashtag.create({
      data: { name: normalizedName }
    });
  }

  // Check if already following
  const existing = await prisma.hashtagFollow.findUnique({
    where: {
      hashtagId_userId: {
        hashtagId: hashtag.id,
        userId
      }
    }
  });

  if (existing) {
    return existing;
  }

  // Create follow relationship
  return await prisma.hashtagFollow.create({
    data: {
      userId,
      hashtagId: hashtag.id
    }
  });
}

export async function unfollowHashtag(userId: string, hashtagName: string): Promise<boolean> {
  const hashtag = await prisma.hashtag.findUnique({
    where: { name: hashtagName.toLowerCase().replace(/^#/, '') }
  });

  if (!hashtag) {
    return false;
  }

  const result = await prisma.hashtagFollow.deleteMany({
    where: {
      userId,
      hashtagId: hashtag.id
    }
  });

  return result.count > 0;
}

export async function isFollowingHashtag(userId: string, hashtagName: string): Promise<boolean> {
  const normalizedName = hashtagName.toLowerCase().replace(/^#/, '');

  const hashtag = await prisma.hashtag.findUnique({
    where: { name: normalizedName }
  });

  if (!hashtag) {
    return false;
  }

  const follow = await prisma.hashtagFollow.findUnique({
    where: {
      hashtagId_userId: {
        hashtagId: hashtag.id,
        userId
      }
    }
  });

  return !!follow;
}

export async function searchUsers(query: string, limit: number = 20) {
  return await prisma.user.findMany({
    where: {
      OR: [
        {
          name: {
            contains: query,
            mode: 'insensitive'
          }
        },
        {
          email: {
            contains: query,
            mode: 'insensitive'
          }
        }
      ]
    },
    select: {
      id: true,
      name: true,
      image: true,
      profile: {
        select: {
          headline: true,
          bio: true,
          location: true
        }
      }
    },
    take: limit
  });
}
