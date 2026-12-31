import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

interface CreateCollectionParams {
  userId: string;
  title: string;
  description?: string;
  imageUrl?: string;
  topic: string;
  visibility?: "public" | "private" | "unlisted";
}

interface UpdateCollectionParams {
  title?: string;
  description?: string;
  imageUrl?: string;
  topic?: string;
  visibility?: "public" | "private" | "unlisted";
}

/**
 * Creates a new curated collection
 */
export async function createCollection({
  userId,
  title,
  description,
  imageUrl,
  topic,
  visibility = "public",
}: CreateCollectionParams) {
  try {
    const collection = await prisma.collection.create({
      data: {
        userId,
        title,
        description,
        imageUrl,
        topic,
        visibility,
      },
    });

    return collection;
  } catch (error) {
    console.error("Error creating collection:", error);
    throw error;
  }
}

/**
 * Updates an existing collection
 */
export async function updateCollection(
  collectionId: string,
  userId: string,
  updates: UpdateCollectionParams
) {
  try {
    // Verify ownership
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
    });

    if (!collection || collection.userId !== userId) {
      throw new Error("Unauthorized: You don't own this collection");
    }

    const updated = await prisma.collection.update({
      where: { id: collectionId },
      data: updates,
    });

    return updated;
  } catch (error) {
    console.error("Error updating collection:", error);
    throw error;
  }
}

/**
 * Adds a post to a collection
 */
export async function addPostToCollection(
  collectionId: string,
  postId: string,
  userId: string
) {
  try {
    // Verify collection ownership
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
    });

    if (!collection || collection.userId !== userId) {
      throw new Error("Unauthorized: You don't own this collection");
    }

    // Check if post exists
    const post = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error("Post not found");
    }

    // Check if already added
    const existing = await prisma.collectionPost.findUnique({
      where: { collectionId_postId: { collectionId, postId } },
    });

    if (existing) {
      throw new Error("Post already in collection");
    }

    const collectionPost = await prisma.collectionPost.create({
      data: {
        collectionId,
        postId,
      },
    });

    // Update posts count
    await prisma.collection.update({
      where: { id: collectionId },
      data: {
        postsCount: { increment: 1 },
      },
    });

    return collectionPost;
  } catch (error) {
    console.error("Error adding post to collection:", error);
    throw error;
  }
}

/**
 * Removes a post from a collection
 */
export async function removePostFromCollection(
  collectionId: string,
  postId: string,
  userId: string
) {
  try {
    // Verify collection ownership
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
    });

    if (!collection || collection.userId !== userId) {
      throw new Error("Unauthorized: You don't own this collection");
    }

    await prisma.collectionPost.delete({
      where: { collectionId_postId: { collectionId, postId } },
    });

    // Update posts count
    await prisma.collection.update({
      where: { id: collectionId },
      data: {
        postsCount: { decrement: 1 },
      },
    });
  } catch (error) {
    console.error("Error removing post from collection:", error);
    throw error;
  }
}

/**
 * Follows a collection
 */
export async function followCollection(collectionId: string, userId: string) {
  try {
    // Check if collection exists
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
    });

    if (!collection) {
      throw new Error("Collection not found");
    }

    // Check if already following
    const existing = await prisma.collectionFollower.findUnique({
      where: { collectionId_userId: { collectionId, userId } },
    });

    if (existing) {
      throw new Error("Already following this collection");
    }

    const follower = await prisma.collectionFollower.create({
      data: {
        collectionId,
        userId,
      },
    });

    // Update followers count
    await prisma.collection.update({
      where: { id: collectionId },
      data: {
        followersCount: { increment: 1 },
      },
    });

    return follower;
  } catch (error) {
    console.error("Error following collection:", error);
    throw error;
  }
}

/**
 * Unfollows a collection
 */
export async function unfollowCollection(
  collectionId: string,
  userId: string
) {
  try {
    await prisma.collectionFollower.delete({
      where: { collectionId_userId: { collectionId, userId } },
    });

    // Update followers count
    await prisma.collection.update({
      where: { id: collectionId },
      data: {
        followersCount: { decrement: 1 },
      },
    });
  } catch (error) {
    console.error("Error unfollowing collection:", error);
    throw error;
  }
}

/**
 * Gets trending collections
 */
export async function getTrendingCollections(
  limit: number = 20,
  offset: number = 0
) {
  try {
    const collections = await prisma.collection.findMany({
      where: {
        visibility: "public",
        followersCount: { gt: 0 },
      },
      include: {
        curator: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: [{ followersCount: "desc" }, { createdAt: "desc" }],
      take: limit,
      skip: offset,
    });

    const total = await prisma.collection.count({
      where: {
        visibility: "public",
        followersCount: { gt: 0 },
      },
    });

    return { collections, total };
  } catch (error) {
    console.error("Error getting trending collections:", error);
    throw error;
  }
}

/**
 * Gets recommended collections for a user based on their interests
 */
export async function getRecommendedCollections(
  userId: string,
  limit: number = 10,
  offset: number = 0
) {
  try {
    // Get user's interests from the topics they follow
    const userFollowedCollections = await prisma.collectionFollower.findMany({
      where: { userId },
      include: {
        collection: {
          select: { topic: true },
        },
      },
    });

    const userTopics = userFollowedCollections.map((f) => f.collection.topic);

    // Recommend collections from same topics that user doesn't follow
    const recommended = await prisma.collection.findMany({
      where: {
        visibility: "public",
        topic: userTopics.length > 0 ? { in: userTopics } : undefined,
        followers: {
          none: {
            userId,
          },
        },
      },
      include: {
        curator: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { followersCount: "desc" },
      take: limit,
      skip: offset,
    });

    // If not enough recommendations from user's topics, add trending collections
    if (recommended.length < limit) {
      const trending = await prisma.collection.findMany({
        where: {
          visibility: "public",
          followers: {
            none: {
              userId,
            },
          },
        },
        include: {
          curator: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
        orderBy: { followersCount: "desc" },
        take: limit - recommended.length,
      });

      return [...recommended, ...trending];
    }

    return recommended;
  } catch (error) {
    console.error("Error getting recommended collections:", error);
    throw error;
  }
}

/**
 * Gets a collection with its posts
 */
export async function getCollection(
  collectionId: string,
  limit: number = 20,
  offset: number = 0,
  userId?: string
) {
  try {
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
      include: {
        curator: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    if (!collection) {
      throw new Error("Collection not found");
    }

    // Get posts in collection
    const posts = await prisma.collectionPost.findMany({
      where: { collectionId },
      include: {
        post: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
            reactions: true,
            comments: {
              select: { id: true },
            },
            savedPosts: userId
              ? {
                  where: { userId },
                  select: { id: true },
                }
              : false,
          },
        },
      },
      orderBy: { addedAt: "desc" },
      take: limit,
      skip: offset,
    });

    const isFollowing = userId
      ? !!(await prisma.collectionFollower.findUnique({
          where: { collectionId_userId: { collectionId, userId } },
        }))
      : false;

    return {
      collection: {
        ...collection,
        isFollowing,
      },
      posts: posts.map((cp) => cp.post),
      total: collection.postsCount,
    };
  } catch (error) {
    console.error("Error getting collection:", error);
    throw error;
  }
}

/**
 * Gets curator's profile and collections
 */
export async function getCuratorProfile(curatorId: string) {
  try {
    const curator = await prisma.user.findUnique({
      where: { id: curatorId },
      select: {
        id: true,
        name: true,
        image: true,
        createdAt: true,
        profile: {
          select: {
            headline: true,
            bio: true,
            photoUrl: true,
          },
        },
      },
    });

    if (!curator) {
      throw new Error("Curator not found");
    }

    // Get curator's collections
    const collections = await prisma.collection.findMany({
      where: {
        userId: curatorId,
        visibility: "public",
      },
      orderBy: { followersCount: "desc" },
      take: 10,
    });

    // Get total metrics
    const totalFollowers = await prisma.collectionFollower.count({
      where: {
        collection: {
          userId: curatorId,
        },
      },
    });

    const totalPosts = await prisma.collectionPost.count({
      where: {
        collection: {
          userId: curatorId,
        },
      },
    });

    return {
      curator,
      collections,
      stats: {
        totalCollections: collections.length,
        totalFollowers,
        totalPosts,
      },
    };
  } catch (error) {
    console.error("Error getting curator profile:", error);
    throw error;
  }
}

/**
 * Gets collections followed by a user
 */
export async function getUserFollowedCollections(
  userId: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const followed = await prisma.collectionFollower.findMany({
      where: { userId },
      include: {
        collection: {
          include: {
            curator: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
      },
      orderBy: { followedAt: "desc" },
      take: limit,
      skip: offset,
    });

    const total = await prisma.collectionFollower.count({
      where: { userId },
    });

    return {
      collections: followed.map((f) => f.collection),
      total,
    };
  } catch (error) {
    console.error("Error getting user followed collections:", error);
    throw error;
  }
}

/**
 * Gets collections created by a user
 */
export async function getUserCuratedCollections(
  userId: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const collections = await prisma.collection.findMany({
      where: { userId },
      include: {
        curator: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    });

    const total = await prisma.collection.count({
      where: { userId },
    });

    return { collections, total };
  } catch (error) {
    console.error("Error getting user curated collections:", error);
    throw error;
  }
}

/**
 * Searches collections by title and topic
 */
export async function searchCollections(
  query: string,
  topic?: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const collections = await prisma.collection.findMany({
      where: {
        visibility: "public",
        AND: [
          {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          },
          topic ? { topic } : {},
        ],
      },
      include: {
        curator: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { followersCount: "desc" },
      take: limit,
      skip: offset,
    });

    const total = await prisma.collection.count({
      where: {
        visibility: "public",
        AND: [
          {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          },
          topic ? { topic } : {},
        ],
      },
    });

    return { collections, total };
  } catch (error) {
    console.error("Error searching collections:", error);
    throw error;
  }
}

/**
 * Gets collections by topic
 */
export async function getCollectionsByTopic(
  topic: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const collections = await prisma.collection.findMany({
      where: {
        visibility: "public",
        topic,
      },
      include: {
        curator: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { followersCount: "desc" },
      take: limit,
      skip: offset,
    });

    const total = await prisma.collection.count({
      where: {
        visibility: "public",
        topic,
      },
    });

    return { collections, total };
  } catch (error) {
    console.error("Error getting collections by topic:", error);
    throw error;
  }
}

/**
 * Gets trending topics (topics with most active collections)
 */
export async function getTrendingTopics(limit: number = 20) {
  try {
    const results = await prisma.collection.groupBy({
      by: ["topic"],
      where: { visibility: "public" },
      _count: {
        id: true,
      },
      _sum: {
        followersCount: true,
      },
      orderBy: {
        _sum: {
          followersCount: "desc",
        },
      },
      take: limit,
    });

    const topics = await Promise.all(
      results.map(async (result) => ({
        topic: result.topic,
        collectionsCount: result._count.id,
        followersCount: result._sum.followersCount ?? 0,
      }))
    );

    return topics;
  } catch (error) {
    console.error("Error getting trending topics:", error);
    throw error;
  }
}

/**
 * Gets collection followers
 */
export async function getCollectionFollowers(
  collectionId: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const followers = await prisma.collectionFollower.findMany({
      where: { collectionId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
      orderBy: { followedAt: "desc" },
      take: limit,
      skip: offset,
    });

    const total = await prisma.collectionFollower.count({
      where: { collectionId },
    });

    return {
      followers: followers.map((f) => f.user),
      total,
    };
  } catch (error) {
    console.error("Error getting collection followers:", error);
    throw error;
  }
}

/**
 * Deletes a collection
 */
export async function deleteCollection(
  collectionId: string,
  userId: string
) {
  try {
    // Verify ownership
    const collection = await prisma.collection.findUnique({
      where: { id: collectionId },
    });

    if (!collection || collection.userId !== userId) {
      throw new Error("Unauthorized: You don't own this collection");
    }

    // Delete associated collection posts and followers
    await prisma.collectionPost.deleteMany({
      where: { collectionId },
    });

    await prisma.collectionFollower.deleteMany({
      where: { collectionId },
    });

    // Delete collection
    await prisma.collection.delete({
      where: { id: collectionId },
    });
  } catch (error) {
    console.error("Error deleting collection:", error);
    throw error;
  }
}

/**
 * Checks if user is following a collection
 */
export async function isFollowingCollection(
  collectionId: string,
  userId: string
): Promise<boolean> {
  try {
    const follower = await prisma.collectionFollower.findUnique({
      where: { collectionId_userId: { collectionId, userId } },
    });

    return !!follower;
  } catch (error) {
    console.error("Error checking if following collection:", error);
    throw error;
  }
}
