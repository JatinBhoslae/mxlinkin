// Learning Path Enrollment - Enroll in or unenroll from a learning path
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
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

    // Check if path exists and is published
    const learningPath = await prisma.learningPath.findUnique({
      where: { id: pathId },
      select: { 
        id: true,
        isPublished: true,
        creatorId: true
      }
    });

    if (!learningPath) {
      return NextResponse.json(
        { error: 'Learning path not found' },
        { status: 404 });
    }

    if (!learningPath.isPublished && learningPath.creatorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Cannot enroll in unpublished path' },
        { status: 403 });
    }

    // Check if already enrolled
    const existingEnrollment = await prisma.learningPathEnrollment.findUnique({
      where: {
        pathId_userId: {
          userId: session.user.id,
          pathId
        }
      }
    });

    if (existingEnrollment) {
      return NextResponse.json(
        { error: 'Already enrolled in this learning path' },
        { status: 400 });
    }

    const enrollment = await prisma.learningPathEnrollment.create({
      data: {
        userId: session.user.id,
        pathId,
        progress: 0
      },
      include: {
        path: {
          select: {
            courses: {
              include: {
                course: {
                  select: {
                    id: true,
                    title: true,
                    thumbnailUrl: true
                  }
                }
              },
              orderBy: {
                order: 'asc'
              }
            }
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      enrollment
    }, { status: 201 });
  } catch (error) {
    console.error('Error enrolling in learning path:', error);
    return NextResponse.json(
        { error: 'Failed to enroll in learning path' },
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

    const enrollment = await prisma.learningPathEnrollment.findUnique({
      where: {
        pathId_userId: {
          userId: session.user.id,
          pathId
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Not enrolled in this learning path' },
        { status: 404 });
    }

    await prisma.learningPathEnrollment.delete({
      where: {
        pathId_userId: {
          userId: session.user.id,
          pathId
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Unenrolled from learning path successfully' 
    });
  } catch (error) {
    console.error('Error unenrolling from learning path:', error);
    return NextResponse.json(
        { error: 'Failed to unenroll from learning path' },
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
    const { progress } = body;

    if (typeof progress !== 'number' || progress < 0 || progress > 100) {
      return NextResponse.json(
        { error: 'Invalid progress value. Must be between 0 and 100' },
        { status: 400 });
    }

    const enrollment = await prisma.learningPathEnrollment.findUnique({
      where: {
        pathId_userId: {
          userId: session.user.id,
          pathId
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Not enrolled in this learning path' },
        { status: 404 });
    }

    const updatedEnrollment = await prisma.learningPathEnrollment.update({
      where: {
        pathId_userId: {
          userId: session.user.id,
          pathId
        }
      },

      data: {
        progress
      },
      include: {
        path: {
          select: {
            id: true,
            title: true,
            description: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      enrollment: updatedEnrollment 
    });
  } catch (error) {
    console.error('Error updating learning path progress:', error);
    return NextResponse.json(
        { error: 'Failed to update progress' },
        { status: 500 });
  }
}
