// QA remediation: volunteering date validation.
import { validDateRange } from '@/lib/qa-validation'
// Volunteer Experience API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const volunteerSchema = z.object({
  role: z.string().min(1, 'Role is required'),
  organization: z.string().min(1, 'Organization is required'),
  cause: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  currentlyVolunteering: z.boolean().optional(),
  description: z.string().optional()
});

// QA remediation (POST): volunteering date validation.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = volunteerSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    if (!validDateRange(validated.startDate, validated.currentlyVolunteering ? null : validated.endDate)) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const volunteer = await prisma.profileVolunteer.create({
      data: {
        profileId: profile.id,
        role: validated.role,
        organization: validated.organization,
        cause: validated.cause || null,
        startDate: validated.startDate ? new Date(validated.startDate) : null,
        endDate: !validated.currentlyVolunteering && validated.endDate ? new Date(validated.endDate) : null,
        currentlyVolunteering: validated.currentlyVolunteering || false,
        description: validated.description || null
      }
    });

    return NextResponse.json(volunteer, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating volunteer experience:', error);
    return NextResponse.json(
        { error: 'Failed to create volunteer experience' },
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

    const volunteers = await prisma.profileVolunteer.findMany({
      where: { profileId: profile.id },

      orderBy: { startDate: 'desc' }
    });

    return NextResponse.json(volunteers, { status: 200 });
  } catch (error) {
    console.error('Error fetching volunteer experiences:', error);
    return NextResponse.json(
        { error: 'Failed to fetch volunteer experiences' },
        { status: 500 });
  }
}