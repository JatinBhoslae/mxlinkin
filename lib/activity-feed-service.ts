/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from './prisma';
import { Prisma } from '@prisma/client';

export type ActivityType = 
  | 'POST_CREATED'
  | 'POST_LIKED'
  | 'COMMENT_CREATED'
  | 'CONNECTION_ACCEPTED'
  | 'COURSE_ENROLLED'
  | 'JOB_APPLIED'
  | 'ARTICLE_PUBLISHED'
  | 'RECOMMENDATION_GIVEN'
  | 'SKILL_ENDORSED'
  | 'FOLLOWED_HASHTAG'
  | 'USER_FOLLOWED'
  | 'EVENT_ATTENDED'
  | 'POLL_VOTED';

export interface ActivityFeedItem {
  id: string;
  userId: string;
  type: ActivityType;
  targetId: string;
  targetType: string;
  content?: string;
  metadata?: Record<string, any>;
  relatedUsers: string[];
  createdAt: Date;
}

export interface EnhancedActivityFeed {
  id: string;
  actor: {
    id: string;
    name: string | null;
    image: string | null;
  };
  action: string;
  actionType: ActivityType;
  target?: {
    id: string;
    type: string;
    title?: string;
    content?: string;
  };
  timestamp: Date;
  isRead: boolean;
  relatedCount?: number;
}

// QA: include accepted public personal collaborations in the member’s own full activity.
async function getPostActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.post.findMany({
    where: {
      OR:[{authorId:userId},{visibility:"PUBLIC",groupId:null,collaborations:{some:{userId,status:"ACCEPTED"}}}]
    },
    include: {
      media: true,
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              experiences: {
                where: { isCurrent: true },
                select: {
                  title: true,
                  company: true,
                  isCurrent: true
                },
                take: 1
              }
            }
          }
        }
      },
      comments: {
        select: { id: true }
      },
      reactions: {
        select: { id: true, userId: true, type: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset
  });
}

async function getConnectionActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId },
        { toUserId: userId }
      ],
      status: 'ACCEPTED'
    },
    include: {
      fromUser: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      toUser: {
        select: {
          id: true,
          name: true,
          image: true
        }
      }
    },
    orderBy: { acceptedAt: 'desc' },
    take: limit,
    skip: offset
  });
}

async function getCommentActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.comment.findMany({
    where: {
      authorId: userId
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      post: {
        select: {
          id: true,
          content: true,
          authorId: true
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset
  });
}

async function getReactionActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.reaction.findMany({
    where: {
      userId
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true
        }
      },
      post: {
        select: {
          id: true,
          content: true,
          authorId: true
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset
  });
}

async function getCourseEnrollmentActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.courseEnrollment.findMany({
    where: {
      userId
    },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          instructor: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        }
      }
    },
    orderBy: { enrolledAt: 'desc' },
    take: limit,
    skip: offset
  });
}

async function getJobApplicationActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.jobApplication.findMany({
    where: {
      userId
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          company: true
        }
      }
    },
    orderBy: { appliedAt: 'desc' },
    take: limit,
    skip: offset
  });
}

async function getArticleActivity(userId: string, limit: number = 50, offset: number = 0) {
  return await prisma.article.findMany({
    where: {
      authorId: userId,
      isDraft: false
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true
        }
      }
    },
    orderBy: { publishedAt: 'desc' },
    take: limit,
    skip: offset
  });
}

export async function getUserActivityFeed(userId: string, limit: number = 50, offset: number = 0) {
  const activities = await Promise.all([
    getPostActivity(userId, Math.ceil(limit / 6), offset),
    getConnectionActivity(userId, Math.ceil(limit / 6), offset),
    getCommentActivity(userId, Math.ceil(limit / 6), offset),
    getReactionActivity(userId, Math.ceil(limit / 6), offset),
    getCourseEnrollmentActivity(userId, Math.ceil(limit / 6), offset),
    getJobApplicationActivity(userId, Math.ceil(limit / 6), offset)
  ]);

  // Flatten and sort by date
  const allActivities: any[] = [];

  activities[0].forEach(post => {
    allActivities.push({
      id: `post-${post.id}`,
      type: 'POST_CREATED',
      actor: post.author,
      content: post.content,
      target: { id: post.id, type: 'POST', content: post.content },
      timestamp: post.createdAt,
      relatedCount: post.reactions.length + post.comments.length,
      post: {
        id: post.id,
        content: post.content,
        createdAt: post.createdAt,
        author: post.author,
        media: post.media,
        _count: {
          reactions: post.reactions.length,
          comments: post.comments.length,
          shares: 0,
        },
        reactions: post.reactions,
      }
    });
  });

  activities[1].forEach(conn => {
    const actor = conn.fromUserId === userId ? conn.toUser : conn.fromUser;
    allActivities.push({
      id: `conn-${conn.id}`,
      type: 'CONNECTION_ACCEPTED',
      actor,
      timestamp: conn.acceptedAt || new Date()
    });
  });

  activities[2].forEach(comment => {
    allActivities.push({
      id: `comment-${comment.id}`,
      type: 'COMMENT_CREATED',
      actor: comment.author,
      content: comment.content,
      target: { id: comment.post.id, type: 'POST', content: comment.post.content },
      timestamp: comment.createdAt,
      post: {
        id: comment.post.id,
        content: comment.post.content,
      }
    });
  });

  activities[3].forEach(reaction => {
    allActivities.push({
      id: `react-${reaction.id}`,
      type: 'POST_LIKED',
      actor: reaction.user,
      target: { id: reaction.post.id, type: 'POST', content: reaction.post.content },
      timestamp: reaction.createdAt
    });
  });

  activities[4].forEach(enrollment => {
    allActivities.push({
      id: `course-${enrollment.id}`,
      type: 'COURSE_ENROLLED',
      actor: enrollment.course.instructor,
      target: { id: enrollment.course.id, type: 'COURSE', title: enrollment.course.title },
      timestamp: enrollment.enrolledAt
    });
  });

  activities[5].forEach(application => {
    allActivities.push({
      id: `job-${application.id}`,
      type: 'JOB_APPLIED',
      actor: { id: userId, name: null, image: null },
      target: { id: application.job.id, type: 'JOB', title: application.job.title },
      timestamp: application.appliedAt
    });
  });

  return allActivities
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limit);
}

export async function getNetworkActivityFeed(userId: string, limit: number = 50, offset: number = 0) {
  // Get connections first
  const connections = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId, status: 'ACCEPTED' },
        { toUserId: userId, status: 'ACCEPTED' }
      ]
    },
    select: {
      fromUserId: true,
      toUserId: true
    }
  });

  const connectedUserIds = new Set<string>();
  connections.forEach(conn => {
    if (conn.fromUserId === userId) {
      connectedUserIds.add(conn.toUserId);
    } else {
      connectedUserIds.add(conn.fromUserId);
    }
  });

  const connectedIds = Array.from(connectedUserIds);

  // Get all activities from connections
  const additionalLimit = Math.ceil(limit / 6);

  const [posts, comments, reactions, courses, jobs, articles] = await Promise.all([
    prisma.post.findMany({
      where: { authorId: { in: connectedIds } },
      include: {
        author: {
          select: { id: true, name: true, image: true }
        },
        comments: { select: { id: true } },
        reactions: { select: { id: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: additionalLimit,
      skip: offset
    }),
    prisma.comment.findMany({
      where: { authorId: { in: connectedIds } },
      include: {
        author: { select: { id: true, name: true, image: true } },
        post: { select: { id: true, content: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: additionalLimit,
      skip: offset
    }),
    prisma.reaction.findMany({
      where: { userId: { in: connectedIds } },
      include: {
        user: { select: { id: true, name: true, image: true } },
        post: { select: { id: true, content: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: additionalLimit,
      skip: offset
    }),
    prisma.courseEnrollment.findMany({
      where: { userId: { in: connectedIds } },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            instructor: { select: { id: true, name: true, image: true } }
          }
        }
      },
      orderBy: { enrolledAt: 'desc' },
      take: additionalLimit,
      skip: offset
    }),
    prisma.jobApplication.findMany({
      where: { userId: { in: connectedIds } },
      include: {
        job: { select: { id: true, title: true, company: true } }
      },
      orderBy: { appliedAt: 'desc' },
      take: additionalLimit,
      skip: offset
    }),
    prisma.article.findMany({
      where: {
        authorId: { in: connectedIds },
        isDraft: false
      },
      include: {
        author: { select: { id: true, name: true, image: true } }
      },
      orderBy: { publishedAt: 'desc' },
      take: additionalLimit,
      skip: offset
    })
  ]);

  const activities: any[] = [];

  posts.forEach(post => {
    activities.push({
      id: `post-${post.id}`,
      type: 'POST_CREATED',
      actor: post.author,
      target: { id: post.id, type: 'POST', content: post.content },
      timestamp: post.createdAt,
      relatedCount: post.reactions.length + post.comments.length
    });
  });

  comments.forEach(comment => {
    activities.push({
      id: `comment-${comment.id}`,
      type: 'COMMENT_CREATED',
      actor: comment.author,
      target: { id: comment.post.id, type: 'POST', content: comment.post.content },
      timestamp: comment.createdAt
    });
  });

  reactions.forEach(reaction => {
    activities.push({
      id: `react-${reaction.id}`,
      type: 'POST_LIKED',
      actor: reaction.user,
      target: { id: reaction.post.id, type: 'POST', content: reaction.post.content },
      timestamp: reaction.createdAt
    });
  });

  courses.forEach(enrollment => {
    activities.push({
      id: `course-${enrollment.id}`,
      type: 'COURSE_ENROLLED',
      actor: enrollment.course.instructor,
      target: { id: enrollment.course.id, type: 'COURSE', title: enrollment.course.title },
      timestamp: enrollment.enrolledAt
    });
  });

  jobs.forEach(application => {
    activities.push({
      id: `job-${application.id}`,
      type: 'JOB_APPLIED',
      actor: { id: application.userId, name: null, image: null },
      target: { id: application.job.id, type: 'JOB', title: application.job.title },
      timestamp: application.appliedAt
    });
  });

  articles.forEach(article => {
    activities.push({
      id: `article-${article.id}`,
      type: 'ARTICLE_PUBLISHED',
      actor: article.author,
      target: { id: article.id, type: 'ARTICLE', title: article.title },
      timestamp: article.publishedAt || new Date()
    });
  });

  return activities
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limit);
}

export async function getHashtagActivityFeed(hashtag: string, limit: number = 50, offset: number = 0) {
  const posts = await prisma.post.findMany({
    where: {
      hashtags: {
        some: {
          name: hashtag.toLowerCase()
        }
      }
    },
    include: {
      author: {
        select: { id: true, name: true, image: true }
      },
      hashtags: {
        select: { name: true }
      },
      reactions: { select: { id: true } },
      comments: { select: { id: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset
  });

  return posts.map(post => ({
    id: `post-${post.id}`,
    type: 'POST_CREATED',
    actor: post.author,
    target: { id: post.id, type: 'POST', content: post.content },
    timestamp: post.createdAt,
    relatedCount: post.reactions.length + post.comments.length
  }));
}
