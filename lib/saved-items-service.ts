import prisma from '@/lib/prisma';

/**
 * Save a post for later
 */
export async function savePost(
  userId: string,
  postId: string,
  collectionId?: string
) {
  try {
    // Check if already saved
    const existing = await prisma.savedPost.findUnique({
      where: {
        postId_userId: {
          postId,
          userId
        }
      }
    });

    if (existing) {
      // Update collection if collectionId provided
      if (collectionId) {
        return await prisma.savedPost.update({
          where: {
            postId_userId: {
              postId,
              userId
            }
          },
          data: { collectionId }
        });
      }
      return existing;
    }

    // Create new saved post
    const savedPost = await prisma.savedPost.create({
      data: {
        userId,
        postId,
        collectionId: collectionId || null
      },
      include: {
        post: {
          select: {
            id: true,
            content: true,
            author: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        }
      }
    });

    return savedPost;
  } catch (error) {
    console.error('Error saving post:', error);
    throw error;
  }
}

/**
 * Unsave a post
 */
export async function unsavePost(userId: string, postId: string) {
  try {
    const result = await prisma.savedPost.deleteMany({
      where: {
        userId,
        postId
      }
    });

    return result.count > 0;
  } catch (error) {
    console.error('Error unsaving post:', error);
    throw error;
  }
}

/**
 * Check if a post is saved by user
 */
export async function isPostSaved(userId: string, postId: string) {
  try {
    const saved = await prisma.savedPost.count({
      where: {
        userId,
        postId
      }
    });

    return saved > 0;
  } catch (error) {
    console.error('Error checking if post is saved:', error);
    throw error;
  }
}

/**
 * Get saved posts for a user
 */
export async function getSavedPosts(
  userId: string,
  limit = 20,
  offset = 0,
  collectionId?: string
) {
  try {
    const where: any = { userId };
    if (collectionId) {
      where.collectionId = collectionId;
    }

    const savedPosts = await prisma.savedPost.findMany({
      where,
      orderBy: { savedAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        post: {
          select: {
            id: true,
            content: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                name: true,
                image: true
              }
            },
            _count: {
              select: {
                comments: true,
                reactions: true
              }
            }
          }
        }
      }
    });

    const total = await prisma.savedPost.count({ where });

    return { posts: savedPosts, total };
  } catch (error) {
    console.error('Error fetching saved posts:', error);
    throw error;
  }
}

/**
 * Save a job posting
 */
export async function saveJob(userId: string, jobId: string) {
  try {
    const existing = await prisma.savedJob.findUnique({
      where: {
        jobId_userId: {
          jobId,
          userId
        }
      }
    });

    if (existing) {
      return existing;
    }

    return await prisma.savedJob.create({
      data: { userId, jobId },
      include: {
        job: true
      }
    });
  } catch (error) {
    console.error('Error saving job:', error);
    throw error;
  }
}

/**
 * Unsave a job posting
 */
export async function unsaveJob(userId: string, jobId: string) {
  try {
    const result = await prisma.savedJob.deleteMany({
      where: { userId, jobId }
    });

    return result.count > 0;
  } catch (error) {
    console.error('Error unsaving job:', error);
    throw error;
  }
}

/**
 * Get saved jobs for a user
 */
export async function getSavedJobs(
  userId: string,
  limit = 20,
  offset = 0
) {
  try {
    const jobs = await prisma.savedJob.findMany({
      where: { userId },
      orderBy: { savedAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        job: {
          select: {
            id: true,
            title: true,
            description: true,
            company: true,
            location: true,
            createdAt: true
          }
        }
      }
    });

    const total = await prisma.savedJob.count({ where: { userId } });

    return { jobs, total };
  } catch (error) {
    console.error('Error fetching saved jobs:', error);
    throw error;
  }
}

/**
 * Create a collection for saved items
 */
export async function createCollection(
  userId: string,
  name: string,
  description?: string,
  isPrivate = true
) {
  try {
    const collection = await prisma.savedItemsCollection.create({
      data: {
        userId,
        name,
        description,
        isPrivate
      }
    });

    return collection;
  } catch (error) {
    if ((error as any).code === 'P2002') {
      throw new Error('Collection with this name already exists');
    }
    console.error('Error creating collection:', error);
    throw error;
  }
}

/**
 * Update a collection
 */
export async function updateCollection(
  collectionId: string,
  userId: string,
  updates: {
    name?: string;
    description?: string;
    isPrivate?: boolean;
  }
) {
  try {
    // Verify ownership
    const collection = await prisma.savedItemsCollection.findUnique({
      where: { id: collectionId }
    });

    if (!collection || collection.userId !== userId) {
      throw new Error('Unauthorized');
    }

    return await prisma.savedItemsCollection.update({
      where: { id: collectionId },
      data: updates
    });
  } catch (error) {
    console.error('Error updating collection:', error);
    throw error;
  }
}

/**
 * Delete a collection
 */
export async function deleteCollection(
  collectionId: string,
  userId: string
) {
  try {
    // Verify ownership
    const collection = await prisma.savedItemsCollection.findUnique({
      where: { id: collectionId }
    });

    if (!collection || collection.userId !== userId) {
      throw new Error('Unauthorized');
    }

    // Delete collection and remove from posts
    await prisma.savedPost.updateMany({
      where: { collectionId },
      data: { collectionId: null }
    });

    await prisma.savedItemsCollection.delete({
      where: { id: collectionId }
    });

    return true;
  } catch (error) {
    console.error('Error deleting collection:', error);
    throw error;
  }
}

/**
 * Get all collections for a user
 */
export async function getUserCollections(userId: string) {
  try {
    const collections = await prisma.savedItemsCollection.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { savedPosts: true }
        }
      }
    });

    return collections;
  } catch (error) {
    console.error('Error fetching user collections:', error);
    throw error;
  }
}

/**
 * Get collection details with posts
 */
export async function getCollection(
  collectionId: string,
  limit = 20,
  offset = 0
) {
  try {
    const collection = await prisma.savedItemsCollection.findUnique({
      where: { id: collectionId },
      include: {
        savedPosts: {
          orderBy: { savedAt: 'desc' },
          take: limit,
          skip: offset,
          include: {
            post: {
              select: {
                id: true,
                content: true,
                author: {
                  select: {
                    id: true,
                    name: true,
                    image: true
                  }
                }
              }
            }
          }
        },
        _count: {
          select: { savedPosts: true }
        }
      }
    });

    if (!collection) {
      return null;
    }

    return {
      ...collection,
      total: collection._count.savedPosts
    };
  } catch (error) {
    console.error('Error fetching collection:', error);
    throw error;
  }
}

/**
 * Add post to collection
 */
export async function addPostToCollection(
  postId: string,
  collectionId: string,
  userId: string
) {
  try {
    // Verify collection ownership
    const collection = await prisma.savedItemsCollection.findUnique({
      where: { id: collectionId }
    });

    if (!collection || collection.userId !== userId) {
      throw new Error('Unauthorized');
    }

    // Add post to collection
    const savedPost = await prisma.savedPost.findUnique({
      where: {
        postId_userId: {
          postId,
          userId
        }
      }
    });

    if (!savedPost) {
      throw new Error('Post not saved by user');
    }

    return await prisma.savedPost.update({
      where: {
        postId_userId: {
          postId,
          userId
        }
      },
      data: { collectionId }
    });
  } catch (error) {
    console.error('Error adding post to collection:', error);
    throw error;
  }
}

/**
 * Remove post from collection
 */
export async function removePostFromCollection(
  postId: string,
  collectionId: string,
  userId: string
) {
  try {
    // Verify collection ownership
    const collection = await prisma.savedItemsCollection.findUnique({
      where: { id: collectionId }
    });

    if (!collection || collection.userId !== userId) {
      throw new Error('Unauthorized');
    }

    return await prisma.savedPost.update({
      where: {
        postId_userId: {
          postId,
          userId
        }
      },
      data: { collectionId: null }
    });
  } catch (error) {
    console.error('Error removing post from collection:', error);
    throw error;
  }
}

/**
 * Get total saved count for user
 */
export async function getSavedStats(userId: string) {
  try {
    const [postsCount, jobsCount, collectionsCount] = await Promise.all([
      prisma.savedPost.count({ where: { userId } }),
      prisma.savedJob.count({ where: { userId } }),
      prisma.savedItemsCollection.count({ where: { userId } })
    ]);

    return {
      postsCount,
      jobsCount,
      collectionsCount,
      total: postsCount + jobsCount
    };
  } catch (error) {
    console.error('Error fetching saved stats:', error);
    throw error;
  }
}

/**
 * Search saved posts
 */
export async function searchSavedPosts(
  userId: string,
  query: string,
  limit = 20,
  offset = 0
) {
  try {
    const savedPosts = await prisma.savedPost.findMany({
      where: {
        userId,
        post: {
          content: {
            contains: query,
            mode: 'insensitive'
          }
        }
      },
      orderBy: { savedAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        post: {
          select: {
            id: true,
            content: true,
            author: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    const total = await prisma.savedPost.count({
      where: {
        userId,
        post: {
          content: {
            contains: query,
            mode: 'insensitive'
          }
        }
      }
    });

    return { posts: savedPosts, total };
  } catch (error) {
    console.error('Error searching saved posts:', error);
    throw error;
  }
}
