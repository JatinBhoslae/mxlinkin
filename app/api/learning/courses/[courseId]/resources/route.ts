// Course Resources (downloadable materials)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createResourceSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  fileUrl: z.string().url(),
  fileType: z.string().optional(),
  fileSize: z.number().positive().optional(),
  order: z.number().int().positive().optional()
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId } = await params;
    const body = await req.json();
    const { title, description, fileUrl, fileType, fileSize, order } = createResourceSchema.parse(body);

    // Check if user is instructor or admin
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
        { error: 'Only course instructor can add resources' },
        { status: 403 });
    }

    // Get next order if not provided
    let resourceOrder = order;
    if (!resourceOrder) {
      const lastResource = await prisma.courseResource.findFirst({
        where: { courseId },

        orderBy: { order: 'desc' },
        select: { order: true }
      });
      resourceOrder = (lastResource?.order ?? 0) + 1;
    }

    const resource = await prisma.courseResource.create({
      data: {
        courseId,
        title,
        description,
        fileUrl,
        fileType: fileType || 'file',
        fileSize,
        order: resourceOrder
      }
    });

    return NextResponse.json({ 
      success: true, 
      resource
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating course resource:', error);
    return NextResponse.json(
        { error: 'Failed to create resource' },
        { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId } = await params;

    // Verify course enrollment or instructor status
    const [enrollment, course] = await Promise.all([
      prisma.courseEnrollment.findUnique({
        where: {
          courseId_userId: {
            userId: session.user.id,
            courseId
          }
        }
      }),
      prisma.course.findUnique({
        where: { id: courseId },
        select: { instructorId: true }
      })
    ]);
    if (!enrollment && course?.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Must be enrolled in course or be instructor to view resources' },
        { status: 403 });
    }

    const resources = await prisma.courseResource.findMany({
      where: { courseId },

      orderBy: { order: 'asc' }
    });

    return NextResponse.json({ 
      success: true, 
      resources 
    });
  } catch (error) {
    console.error('Error fetching course resources:', error);
    return NextResponse.json(
      { error: 'Failed to fetch resources' },
      { status: 500 }
    );
  }
}
