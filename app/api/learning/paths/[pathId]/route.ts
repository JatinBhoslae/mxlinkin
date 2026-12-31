// Learning Path Details - Update, Delete, Get individual path
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { z } from 'zod';
import { prisma } from '@/lib/db';

const updateLearningPathSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  duration: z.number().positive().optional(),
  isPublished: z.boolean().optional(),
  courses: z.array(z.object({
    courseId: z.string(),
    order: z.number().int().positive(),
    isRequired: z.boolean().optional().default(true)
  })).optional()
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ pathId: string }> },
) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { pathId } = await params;

    const learningPath = await prisma.learningPath.findUnique({
      where: { id: pathId },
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
              include: {
                instructor: {
                  select: {
                    id: true,
                    name: true,
                    image: true
                  }
                },
                _count: {
                  select: {
                    enrollments: true
                  }
                }
              }
            }
          },
          orderBy: {
            order: 'asc'
          }
        },
        enrollments: {
          where: {
            userId: session.user.id
          },
          select: {
            id: true,
            completedAt: true,
            enrolledAt: true
          }
        },
        _count: {
          select: {
            enrollments: true
          }
        }
      }
    });

    if (!learningPath) {
      return NextResponse.json(
        { error: 'Learning path not found' },
        { status: 404 });
    }

    // Check if user can view unpublished path
    if (!learningPath.isPublished && learningPath.creatorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Learning path not found' },
        { status: 404 });
    }

    return NextResponse.json({ 
      success: true, 
      path: learningPath 
    });
  } catch (error) {
    console.error('Error fetching learning path:', error);
    return NextResponse.json(
        { error: 'Failed to fetch learning path' },
        { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pathId: string }> },
) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { pathId } = await params;
    const body = await req.json();
    const data = updateLearningPathSchema.parse(body);

    // Check ownership
    const existingPath = await prisma.learningPath.findUnique({
      where: { id: pathId },
      select: { creatorId: true }
    });

    if (!existingPath) {
      return NextResponse.json(
        { error: 'Learning path not found' },
        { status: 404 });
    }

    if (existingPath.creatorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    // If courses are being updated, delete old ones and create new ones
    const updateData: any = {
      title: data.title,
      description: data.description,
      level: data.level,
      duration: data.duration,
      isPublished: data.isPublished
    };

    if (data.courses) {
      // Delete existing course associations
      await prisma.learningPathCourse.deleteMany({
        where: { pathId }
      });

      // Create new course associations
      updateData.courses = {
        create: data.courses.map(({ courseId, order, isRequired }) => ({
          courseId,
          order,
          isRequired: isRequired ?? true
        }))
      };
    }

    const learningPath = await prisma.learningPath.update({
      where: { id: pathId },

      data: updateData,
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
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating learning path:', error);
    return NextResponse.json(
        { error: 'Failed to update learning path' },
        { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ pathId: string }> },
) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { pathId } = await params;

    // Check ownership
    const existingPath = await prisma.learningPath.findUnique({
      where: { id: pathId },
      select: { creatorId: true }
    });

    if (!existingPath) {
      return NextResponse.json(
        { error: 'Learning path not found' },
        { status: 404 });
    }

    if (existingPath.creatorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.learningPath.delete({
      where: { id: pathId }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Learning path deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting learning path:', error);
    return NextResponse.json(
        { error: 'Failed to delete learning path' },
        { status: 500 });
  }
}
