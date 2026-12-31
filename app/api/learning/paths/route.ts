// Learning Paths API - Create curated course sequences
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { z } from 'zod';
import { prisma } from '@/lib/db';

const createLearningPathSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  duration: z.number().positive().optional(),
  estimatedHours: z.number().positive().optional(),
  isPublished: z.boolean().optional().default(false),
  skillsGained: z.array(z.string()).optional(),
  courses: z.array(z.object({
    courseId: z.string(),
    order: z.number().int().positive(),
    isRequired: z.boolean().optional(),
    isOptional: z.boolean().optional()
  })).optional()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, description, level, difficulty, duration, estimatedHours, isPublished, courses } = createLearningPathSchema.parse(body);

    const finalLevel = level || difficulty || 'BEGINNER';
    const finalDuration = duration || estimatedHours;

    const learningPath = await prisma.learningPath.create({
      data: {
        title,
        description,
        level: finalLevel,
        duration: finalDuration,
        isPublished,
        creatorId: session.user.id,
        courses: courses ? {
          create: courses.map(({ courseId, order, isRequired, isOptional }) => ({
            courseId,
            order,
            isRequired: isRequired !== undefined ? isRequired : isOptional !== undefined ? !isOptional : true
          }))
        } : undefined
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        courses: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                description: true,
                thumbnailUrl: true,
                level: true,
                duration: true,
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
          orderBy: {
            order: 'asc'
          }
        },
        _count: {
          select: {
            enrollments: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      path: learningPath
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 });
    }
    console.error('Error creating learning path:', error);
    return NextResponse.json(
        { error: 'Failed to create learning path' },
        { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const level = searchParams.get('level');
    const published = searchParams.get('published');
    const myPaths = searchParams.get('myPaths') === 'true';
    const enrolled = searchParams.get('enrolled') === 'true';

    const skip = (page - 1) * limit;

    const where: any = {};

    if (level) {
      where.level = level;
    }

    if (published !== null && published !== undefined) {
      where.isPublished = published === 'true';
    } else if (!myPaths && !enrolled) {
      // Default to showing only published paths for browse
      where.isPublished = true;
    }

    if (myPaths) {
      where.creatorId = session.user.id;
    }

    if (enrolled) {
      where.enrollments = {
        some: {
          userId: session.user.id
        }
      };
    }

    const [paths, total] = await Promise.all([
      prisma.learningPath.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true
            }
          },
          courses: {
            include: {
              course: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  thumbnailUrl: true,
                  level: true,
                  duration: true
                }
              }
            },
            orderBy: {
              order: 'asc'
            }
          },
          enrollments: enrolled ? {
            where: {
              userId: session.user.id
            },
            select: {
              id: true,
              completedAt: true,
              enrolledAt: true
            }
          } : undefined,
          _count: {
            select: {
              enrollments: true,
              courses: true
            }
          }
        },
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc'
        }
      }),
      prisma.learningPath.count({ where })
    ]);

    const formattedPaths = paths.map((path) => ({
      ...path,
      difficulty: path.level,
      estimatedHours: path.duration ?? 0,
      skillsGained: [],
      enrollmentCount: path._count?.enrollments ?? 0,
      completionRate: 0,
      certificate: true,
      createdBy: path.creator,
    }));

    return NextResponse.json({ 
      success: true,
      paths: formattedPaths,
      total,
      page,
      limit,
      hasMore: total > skip + limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error fetching learning paths:', error);
    return NextResponse.json(
      { error: 'Failed to fetch learning paths' },
      { status: 500 }
    );
  }
}
