// QA remediation: project date validation.
import { validDateRange } from '@/lib/qa-validation'
// Projects API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const projectSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  currentlyWorking: z.boolean().optional(),
  associatedWith: z.string().optional()
});

// QA remediation (POST): project date validation.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = projectSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    if (!validDateRange(validated.startDate, validated.currentlyWorking ? null : validated.endDate)) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const project = await prisma.profileProject.create({
      data: {
        profileId: profile.id,
        name: validated.name,
        description: validated.description || null,
        url: validated.url || null,
        startDate: validated.startDate ? new Date(validated.startDate) : null,
        endDate: !validated.currentlyWorking && validated.endDate ? new Date(validated.endDate) : null,
        currentlyWorking: validated.currentlyWorking || false,
        associatedWith: validated.associatedWith || null
      }
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating project:', error);
    return NextResponse.json(
        { error: 'Failed to create project' },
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
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json([], { status: 200 });
    }

    const projects = await prisma.profileProject.findMany({
      where: { profileId: profile.id },

      orderBy: { startDate: 'desc' }
    });

    return NextResponse.json(projects, { status: 200 });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
        { error: 'Failed to fetch projects' },
        { status: 500 });
  }
}