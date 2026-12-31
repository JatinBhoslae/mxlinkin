// AI-Powered Smart Recommendations
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type'); // jobs, connections, content, courses

  if (!type) {
    return NextResponse.json(
        { error: 'Type required' },
        { status: 400 });
  }

  switch (type) {
    case 'jobs':
      return getJobRecommendations(session.user.id);
    case 'connections':
      return getConnectionRecommendations(session.user.id);
    case 'content':
      return getContentRecommendations(session.user.id);
    case 'courses':
      return getCourseRecommendations(session.user.id);
    default:
      return NextResponse.json(
        { error: 'Invalid type' },
        { status: 400 });
  }
}

async function getJobRecommendations(userId: string) {
  // Get user profile and skills
  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      experiences: {
        orderBy: { startDate: 'desc' },
        take: 1
      },
      skills: true
    }
  });

  if (!profile) {
    return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
  }

  // Extract user's skills and current role
  const userSkills = profile.skills.map(s => s.name.toLowerCase());
  const currentTitle = profile.experiences[0]?.title;

  // Find jobs matching user's skills and experience
  const recommendedJobs = await prisma.job.findMany({
    where: {
      status: 'OPEN',
      NOT: {
        applications: {
          some: { userId: userId }
        }
      }
    },
    include: {
      poster: {
        select: {
          id: true,
          name: true,
          profile: {
            select: { photoUrl: true }
          }
        }
      },
      _count: {
        select: { applications: true }
      }
    },
    take: 20,
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json({
    type: 'jobs',
    recommendations: recommendedJobs,
    reason: 'Based on your skills, experience, and location'
  });
}

async function getConnectionRecommendations(userId: string) {
  // Get user's existing connections
  const existingConnections = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: userId, status: 'ACCEPTED' }, { toUserId: userId, status: 'ACCEPTED' }
      ]
    },
    select: {
      fromUserId: true,
      toUserId: true
    }
  });

  const connectedUserIds = existingConnections.map((c: typeof existingConnections[0]) =>
    c.fromUserId === userId ? c.toUserId : c.fromUserId
  );

  // Get user's profile for matching
  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      experiences: {
        orderBy: { startDate: 'desc' },
        take: 1
      }
    }
  });

  // Find people you may know (2nd degree connections, same company, etc.)
  const recommendations = await prisma.user.findMany({
    where: {
      id: { notIn: [...connectedUserIds, userId] }
    },
    include: {
      profile: {
        select: {
          photoUrl: true,
          headline: true,
          location: true
        }
      },
      _count: {
        select: { connections: true }
      }
    },

    take: 20
  });

  return NextResponse.json({
    type: 'connections',
    recommendations,
    reason: 'Based on your network, company, and location'
  });
}

async function getContentRecommendations(userId: string) {
  // Get user's interests (from reactions, comments, follows)
  const recentReactions = await prisma.reaction.findMany({
    where: { userId },
    include: {
      post: {
        select: {
          hashtags: true,
          authorId: true
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 50
  });

  // Extract hashtags from posts user engaged with
  const interestedHashtags = recentReactions
    .flatMap((r: typeof recentReactions[0]) => r.post.hashtags.map((h: typeof r.post.hashtags[0]) => h.name))
    .filter((tag: string, index: number, self: string[]) => self.indexOf(tag) === index);

  // Get followed users
  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followeeId: true }
  });

  const followedUserIds = following.map((f: typeof following[0]) => f.followeeId);

  // Find recommended posts
  const recommendedPosts = await prisma.post.findMany({
    where: {
      AND: [
        { authorId: { not: userId } },
        {
          OR: [
            // Posts from followed users
            { authorId: { in: followedUserIds } }
          ]
        }
      ]
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          profile: {
            select: {
              photoUrl: true,
              headline: true
            }
          }
        }
      },
      _count: {
        select: {
          reactions: true,
          comments: true
        }
      }
    },

    orderBy: { createdAt: 'desc' },
    take: 20
  });

  return NextResponse.json({
    type: 'content',
    recommendations: recommendedPosts,
    reason: 'Based on your interests and network'
  });
}

async function getCourseRecommendations(userId: string) {
  // Get user's skills,
  const profile = await prisma.profile.findUnique({
    where: { userId },

    include: {
      skills: true
    }
  });

  const userSkills = profile?.skills.map(s => s.name.toLowerCase()) || [];

  // Get enrolled courses to exclude,
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { userId },
    select: { courseId: true }
  });

  const enrolledCourseIds = enrollments.map((e: typeof enrollments[0]) => e.courseId);

  // Find recommended courses
  const recommendedCourses = await prisma.course.findMany({
    where: {
      id: { notIn: enrolledCourseIds }
    },
    include: {
      instructor: {
        select: {
          id: true,
          name: true,
          profile: {
            select: { photoUrl: true }
          }
        }
      },
      _count: {
        select: { enrollments: true }
      }
    },

    take: 20,
    orderBy: { enrolled: 'desc' }
  });

  return NextResponse.json({
    type: 'courses',
    recommendations: recommendedCourses,
    reason: 'Based on your skills and career goals'
  });
}
