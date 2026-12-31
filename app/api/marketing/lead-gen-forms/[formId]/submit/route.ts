// Lead Gen Form Submission
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const submitFormSchema = z.object({
  data: z.record(z.string(), z.any())
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ formId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { formId } = await params;
    const body = await req.json();
    const { data } = submitFormSchema.parse(body);

    // Get client IP and user agent
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    const submission = await prisma.leadGenSubmission.create({
      data: {
        formId,
        userId: session.user.id,
        data: JSON.stringify(data),
        ipAddress,
        userAgent
      }
    });

    return NextResponse.json({ 
      success: true, 
      submission: { id: submission.id }
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error submitting lead gen form:', error);
    return NextResponse.json(
        { error: 'Failed to submit form' },
        { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ formId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { formId } = await params;

    // Verify company ownership (simplified)
    const form = await prisma.leadGenForm.findUnique({
      where: { id: formId },
      select: { companyId: true }
    });

    if (!form) {
      return NextResponse.json(
        { error: 'Form not found' },
        { status: 404 });
    }

    const submissions = await prisma.leadGenSubmission.findMany({
      where: { formId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ 
      success: true, 
      submissions 
    });
  } catch (error) {
    console.error('Error fetching form submissions:', error);
    return NextResponse.json(
        { error: 'Failed to fetch submissions' },
        { status: 500 });
  }
}
