import { NotificationType } from '@prisma/client';
import prisma from '@/lib/prisma';
import { createNotification } from '@/lib/notification-service';

/**
 * Create a mention when a user is mentioned in a post or comment
 */
export async function createMention(
  contentType: 'post' | 'comment',
  contentId: string,
  mentionerUserId: string,
  mentionedUserId: string,
  startIndex: number,
  endIndex: number
) {
  try {
    const mention = await prisma.mention.create({
      data: {
        postId: contentType === 'post' ? contentId : null,
        commentId: contentType === 'comment' ? contentId : null,
        userId: mentionerUserId,
        mentionedUserId,
        startIndex,
        endIndex
      }
    });

    // Send notification to mentioned user
    await createNotification({
      recipientId: mentionedUserId,
      type: NotificationType.NEW_COMMENT,
      actorId: mentionerUserId,
      message: `You were mentioned in a ${contentType}`,
      metadata: {
        contentType,
        contentId
      }
    });

    return mention;
  } catch (error) {
    console.error('Error creating mention:', error);
    throw error;
  }
}

/**
 * Extract mentions from text (@username pattern)
 * Returns array of {username, startIndex, endIndex}
 */
export function extractMentions(text: string) {
  const mentionRegex = /@(\w+)/g;
  const mentions = [];
  let match;

  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push({
      username: match[1],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
      fullMatch: match[0]
    });
  }

  return mentions;
}

/**
 * Resolve mentions by finding users
 * Takes extracted mentions and looks up users by username
 */
export async function resolveMentions(textMentions: any[]) {
  try {
    const usernames = textMentions.map(m => m.username);

    const users = await prisma.user.findMany({
      where: {
        name: {
          in: usernames,
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        name: true
      }
    });

    return textMentions.map(mention => {
      const user = users.find(u => u.name?.toLowerCase() === mention.username.toLowerCase());
      return {
        ...mention,
        userId: user?.id || null,
        found: !!user
      };
    });
  } catch (error) {
    console.error('Error resolving mentions:', error);
    throw error;
  }
}

/**
 * Create mentions for a post or comment with automatic user resolution
 */
export async function createMentionsFromText(
  contentType: 'post' | 'comment',
  contentId: string,
  mentionerUserId: string,
  text: string
) {
  try {
    // Extract mentions from text
    const textMentions = extractMentions(text);

    if (textMentions.length === 0) {
      return [];
    }

    // Resolve mentions to users
    const resolvedMentions = await resolveMentions(textMentions);

    // Create mentions for found users
    const mentions = [];
    for (const mention of resolvedMentions) {
      if (mention.found && mention.userId && mention.userId !== mentionerUserId) {
        const created = await createMention(
          contentType,
          contentId,
          mentionerUserId,
          mention.userId,
          mention.startIndex,
          mention.endIndex
        );
        mentions.push(created);
      }
    }

    return mentions;
  } catch (error) {
    console.error('Error creating mentions from text:', error);
    throw error;
  }
}

/**
 * Get mentions for a user (where they were mentioned)
 */
export async function getMentionsForUser(
  userId: string,
  limit = 20,
  offset = 0
) {
  try {
    const mentions = await prisma.mention.findMany({
      where: {
        mentionedUserId: userId
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      select: {
        id: true,
        createdAt: true,
        postId: true,
        commentId: true,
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
        },
        comment: {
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

    const total = await prisma.mention.count({
      where: { mentionedUserId: userId }
    });

    return { mentions, total };
  } catch (error) {
    console.error('Error fetching mentions for user:', error);
    throw error;
  }
}

/**
 * Get all mentions in a post
 */
export async function getMentionsInPost(postId: string) {
  try {
    const mentions = await prisma.mention.findMany({
      where: {
        postId
      },
      select: {
        id: true,
        userId: true,
        mentionedUserId: true,
        startIndex: true,
        endIndex: true,
        createdAt: true,
        mentionedUser: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return mentions;
  } catch (error) {
    console.error('Error fetching mentions in post:', error);
    throw error;
  }
}

/**
 * Get all mentions in a comment
 */
export async function getMentionsInComment(commentId: string) {
  try {
    const mentions = await prisma.mention.findMany({
      where: {
        commentId
      },
      select: {
        id: true,
        userId: true,
        mentionedUserId: true,
        startIndex: true,
        endIndex: true,
        createdAt: true,
        mentionedUser: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    return mentions;
  } catch (error) {
    console.error('Error fetching mentions in comment:', error);
    throw error;
  }
}

/**
 * Add tags to a post
 */
export async function addTagsToPost(postId: string, tags: string[]) {
  try {
    const uniqueTags = [...new Set(tags.map(t => t.toLowerCase().trim()))];

    const created = await Promise.all(
      uniqueTags.map(tag =>
        prisma.postTag.create({
          data: {
            postId,
            tag
          }
        }).catch((e) => {
          // Ignore duplicate errors
          if (e.code !== 'P2002') throw e;
          return null;
        })
      )
    );

    return created.filter(t => t !== null);
  } catch (error) {
    console.error('Error adding tags to post:', error);
    throw error;
  }
}

/**
 * Get tags for a post
 */
export async function getPostTags(postId: string) {
  try {
    const tags = await prisma.postTag.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' }
    });

    return tags;
  } catch (error) {
    console.error('Error fetching post tags:', error);
    throw error;
  }
}

/**
 * Remove a tag from a post
 */
export async function removeTagFromPost(postId: string, tag: string) {
  try {
    const result = await prisma.postTag.deleteMany({
      where: {
        postId,
        tag: tag.toLowerCase()
      }
    });

    return result.count > 0;
  } catch (error) {
    console.error('Error removing tag from post:', error);
    throw error;
  }
}

/**
 * Get posts with a specific tag
 */
export async function getPostsByTag(
  tag: string,
  limit = 20,
  offset = 0
) {
  try {
    const posts = await prisma.post.findMany({
      where: {
        tags: {
          some: {
            tag: tag.toLowerCase()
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
        author: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        tags: true,
        mentions: {
          select: {
            mentionedUser: {
              select: {
                name: true
              }
            }
          }
        },
        _count: {
          select: {
            comments: true,
            reactions: true
          }
        }
      }
    });

    const total = await prisma.post.count({
      where: {
        tags: {
          some: {
            tag: tag.toLowerCase()
          }
        }
      }
    });

    return { posts, total };
  } catch (error) {
    console.error('Error fetching posts by tag:', error);
    throw error;
  }
}

/**
 * Search for users to mention (autocomplete for @mentions)
 */
export async function searchUsersForMention(
  query: string,
  limit = 10,
  excludeUserId?: string
) {
  try {
    if (!query || query.length < 1) {
      return [];
    }

    const users = await prisma.user.findMany({
      where: {
        AND: [
          {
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
          ...(excludeUserId ? [{ id: { not: excludeUserId } }] : [])
        ]
      },
      take: limit,
      select: {
        id: true,
        name: true,
        image: true
      }
    });

    return users;
  } catch (error) {
    console.error('Error searching users for mention:', error);
    throw error;
  }
}

/**
 * Get popular tags (trending tags)
 */
export async function getPopularTags(limit = 20) {
  try {
    const tags = await prisma.postTag.groupBy({
      by: ['tag'],
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: limit
    });

    return tags.map(t => ({
      tag: t.tag,
      count: t._count.id
    }));
  } catch (error) {
    console.error('Error fetching popular tags:', error);
    throw error;
  }
}

/**
 * Get trending tags (recently popular)
 */
export async function getTrendingTags(
  hoursAgo = 24,
  limit = 20
) {
  try {
    const sinceDate = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);

    const tags = await prisma.postTag.groupBy({
      by: ['tag'],
      where: {
        createdAt: {
          gte: sinceDate
        }
      },
      _count: {
        id: true
      },
      orderBy: {
        _count: {
          id: 'desc'
        }
      },
      take: limit
    });

    return tags.map(t => ({
      tag: t.tag,
      count: t._count.id,
      timeframe: `${hoursAgo}h`
    }));
  } catch (error) {
    console.error('Error fetching trending tags:', error);
    throw error;
  }
}
