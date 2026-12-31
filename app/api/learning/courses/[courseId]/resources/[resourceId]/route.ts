// Course Resource - Update, Delete individual resource
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateResourceSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  fileUrl: z.string().url().optional(),
  fileType: z.string().optional(),
  fileSize: z.number().positive().optional(),
  order: z.number().int().positive().optional()
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; resourceId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId, resourceId } = await params;
    const body = await req.json();
    const data = updateResourceSchema.parse(body);

    // Check if user is instructor
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 });
    }

    if (course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const resource = await prisma.courseResource.update({
      where: { id: resourceId },
      data
    });

    return NextResponse.json({ 
      success: true, 
      resource 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating course resource:', error);
    return NextResponse.json(
        { error: 'Failed to update resource' },
        { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; resourceId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId, resourceId } = await params;

    // Check if user is instructor
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 });
    }

    if (course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.courseResource.delete({
      where: { id: resourceId }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Resource deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting course resource:', error);
    return NextResponse.json(
        { error: 'Failed to delete resource' },
        { status: 500 });
  }
}
