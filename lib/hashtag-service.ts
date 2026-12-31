import prisma from '@/lib/prisma';

/**
 * Get trending hashtags based on virality score and growth rate
 * Trending is calculated from recent engagement and posting patterns
 */
export async function getTrendingHashtags(limit = 20, offset = 0) {
  try {
    const trendingHashtags = await prisma.hashtagMetric.findMany({
      where: {
        updatedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      orderBy: [
        { viralityScore: 'desc' }
      ],
      take: limit,
      skip: offset,
      select: {
        hashtag: true,
        postCount: true,
        engagementCount: true,
        uniqueUsers: true,
        growthRate24h: true,
        viralityScore: true,
        sentiment: true
      }
    });

    const total = await prisma.hashtagMetric.count({
      where: {
        updatedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
      }
    });

    return {
      hashtags: trendingHashtags,
      total
    };
  } catch (error) {
    console.error('Error fetching trending hashtags:', error);
    throw error;
  }
}

/**
 * Get trending topics across the platform
 */
export async function getTrendingTopics(limit = 20, offset = 0) {
  try {
    const trendingTopics = await prisma.trendingTopic.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      orderBy: [
        { viralityScore: 'desc' }
      ],
      take: limit,
      skip: offset,
      select: {
        id: true,
        topic: true,
        category: true,
        viralityScore: true,
        engagementCount: true,
        postCount: true,
        uniqueUsers: true,
        trendStrength: true,
        momentum: true,
        relatedHashtags: true
      }
    });

    const total = await prisma.trendingTopic.count({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
      }
    });

    return {
      topics: trendingTopics,
      total
    };
  } catch (error) {
    console.error('Error fetching trending topics:', error);
    throw error;
  }
}

/**
 * Search for hashtags by name
 */
export async function searchHashtags(query: string, limit = 20) {
  try {
    if (!query || query.length < 1) {
      return [];
    }

    const searchQuery = query.startsWith('#') ? query.substring(1) : query;

    const hashtags = await prisma.hashtag.findMany({
      where: {
        name: {
          contains: searchQuery,
          mode: 'insensitive'
        }
      },
      take: limit,
      select: {
        id: true,
        name: true,
        usageCount: true
      }
    });

    return hashtags;
  } catch (error) {
    console.error('Error searching hashtags:', error);
    throw error;
  }
}

/**
 * Get hashtag details and metrics
 */
export async function getHashtagDetails(hashtagName: string) {
  try {
    const name = hashtagName.startsWith('#') ? hashtagName.substring(1) : hashtagName;

    const hashtag = await prisma.hashtag.findUnique({
      where: { name: name.toLowerCase() },
      select: {
        id: true,
        name: true,
        usageCount: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!hashtag) {
      return null;
    }

    const metrics = await prisma.hashtagMetric.findUnique({
      where: { hashtag: name.toLowerCase() },
      select: {
        postCount: true,
        engagementCount: true,
        uniqueUsers: true,
        growthRate24h: true,
        growthRate7d: true,
        viralityScore: true,
        sentiment: true,
        topInfluencers: true,
        relatedHashtags: true,
        avgEngagementScore: true
      }
    });

    return {
      ...hashtag,
      metrics: metrics || {}
    };
  } catch (error) {
    console.error('Error fetching hashtag details:', error);
    throw error;
  }
}

/**
 * Get hashtag posts (for hashtag feed)
 */
export async function getHashtagPosts(
  hashtagName: string,
  limit = 20,
  offset = 0,
  userId?: string
) {
  try {
    const name = hashtagName.startsWith('#') ? hashtagName.substring(1) : hashtagName;

    const hashtag = await prisma.hashtag.findUnique({
      where: { name: name.toLowerCase() }
    });

    if (!hashtag) {
      return { posts: [], total: 0 };
    }

    const posts = await prisma.post.findMany({
      where: {
        hashtags: {
          some: {
            id: hashtag.id
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      select: {
        id: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        authorId: true,
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        reactions: {
          select: { id: true },
          where: userId ? { userId } : undefined
        },
        _count: {
          select: {
            reactions: true,
            comments: true
          }
        }
      }
    });

    const total = await prisma.post.count({
      where: {
        hashtags: {
          some: {
            id: hashtag.id
          }
        }
      }
    });

    return { posts, total };
  } catch (error) {
    console.error('Error fetching hashtag posts:', error);
    throw error;
  }
}

/**
 * Get related/suggested hashtags
 */
export async function getSuggestedHashtags(
  baseHashtag: string,
  limit = 10
) {
  try {
    const name = baseHashtag.startsWith('#') ? baseHashtag.substring(1) : baseHashtag;

    const metrics = await prisma.hashtagMetric.findUnique({
      where: { hashtag: name.toLowerCase() },
      select: { relatedHashtags: true }
    });

    if (!metrics || !metrics.relatedHashtags || metrics.relatedHashtags.length === 0) {
      // Fallback: return trending hashtags if no related hashtags
      const trending = await getTrendingHashtags(limit, 0);
      return trending.hashtags.map(h => ({ name: h.hashtag, usageCount: h.postCount }));
    }

    // Fetch details for related hashtags
    const relatedHashtags = await prisma.hashtag.findMany({
      where: {
        name: {
          in: metrics.relatedHashtags
        }
      },
      select: {
        name: true,
        usageCount: true
      }
    });

    return relatedHashtags.slice(0, limit);
  } catch (error) {
    console.error('Error fetching suggested hashtags:', error);
    throw error;
  }
}

/**
 * Update hashtag usage count (called when a post uses a hashtag)
 */
export async function updateHashtagUsage(hashtagName: string) {
  try {
    const name = hashtagName.startsWith('#') ? hashtagName.substring(1) : hashtagName;

    const hashtag = await prisma.hashtag.upsert({
      where: { name: name.toLowerCase() },
      update: {
        usageCount: {
          increment: 1
        }
      },
      create: {
        name: name.toLowerCase(),
        usageCount: 1
      }
    });

    return hashtag;
  } catch (error) {
    console.error('Error updating hashtag usage:', error);
    throw error;
  }
}

/**
 * Calculate virality score for a hashtag based on engagement metrics
 * Score = (engagement * weight1) + (post_growth * weight2) + (unique_users * weight3)
 */
export async function calculateHashtagVirality(hashtagName: string) {
  try {
    const name = hashtagName.startsWith('#') ? hashtagName.substring(1) : hashtagName;

    const metrics = await prisma.hashtagMetric.findUnique({
      where: { hashtag: name.toLowerCase() }
    });

    if (!metrics) return 0;

    // Virality calculation
    const engagementScore = (metrics.engagementCount / Math.max(metrics.postCount, 1)) * 100;
    const growthScore = metrics.growthRate24h * 10;
    const userScore = Math.log(metrics.uniqueUsers + 1) * 5;

    const viralityScore = (engagementScore * 0.4) + (growthScore * 0.3) + (userScore * 0.3);

    // Update virality score
    await prisma.hashtagMetric.update({
      where: { hashtag: name.toLowerCase() },
      data: { viralityScore: Math.round(viralityScore * 100) / 100 }
    });

    return viralityScore;
  } catch (error) {
    console.error('Error calculating hashtag virality:', error);
    throw error;
  }
}

/**
 * Get hashtags for autocomplete suggestions
 */
export async function getHashtagAutocomplete(prefix: string, limit = 10) {
  try {
    const hashtags = await prisma.hashtag.findMany({
      where: {
        name: {
          startsWith: prefix.toLowerCase(),
          mode: 'insensitive'
        }
      },
      orderBy: { usageCount: 'desc' },
      take: limit,
      select: {
        name: true,
        usageCount: true
      }
    });

    return hashtags;
  } catch (error) {
    console.error('Error fetching hashtag autocomplete:', error);
    throw error;
  }
}

/**
 * Get hashtag growth metrics for analytics
 */
export async function getHashtagGrowthMetrics(hashtagName: string) {
  try {
    const name = hashtagName.startsWith('#') ? hashtagName.substring(1) : hashtagName;

    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const metrics = await prisma.hashtagMetric.findUnique({
      where: { hashtag: name.toLowerCase() }
    });

    if (!metrics) {
      return null;
    }

    // Posts in different timeframes
    const hashtag = await prisma.hashtag.findUnique({
      where: { name: name.toLowerCase() }
    });

    const posts24h = hashtag ? await prisma.post.count({
      where: {
        hashtags: { some: { id: hashtag.id } },
        createdAt: { gte: last24h }
      }
    }) : 0;

    const posts7d = hashtag ? await prisma.post.count({
      where: {
        hashtags: { some: { id: hashtag.id } },
        createdAt: { gte: last7d }
      }
    }) : 0;

    const posts30d = hashtag ? await prisma.post.count({
      where: {
        hashtags: { some: { id: hashtag.id } },
        createdAt: { gte: last30d }
      }
    }) : 0;

    return {
      posts24h,
      posts7d,
      posts30d,
      growth24h: metrics.growthRate24h,
      growth7d: metrics.growthRate7d,
      viralityScore: metrics.viralityScore,
      avgEngagementScore: metrics.avgEngagementScore,
      sentiment: metrics.sentiment
    };
  } catch (error) {
    console.error('Error fetching hashtag growth metrics:', error);
    throw error;
  }
}
