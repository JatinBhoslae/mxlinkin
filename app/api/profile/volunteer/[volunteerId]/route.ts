// QA remediation: volunteering date validation.
import { validDateRange } from '@/lib/qa-validation'
// Individual Volunteer Experience API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateVolunteerSchema = z.object({
  role: z.string().min(1).optional(),
  organization: z.string().min(1).optional(),
  cause: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  currentlyVolunteering: z.boolean().optional(),
  description: z.string().optional()
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ volunteerId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { volunteerId } = await params;

    // Get user's profile
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    // Check if volunteer experience exists and belongs to user
    const existingVolunteer = await prisma.profileVolunteer.findUnique({
      where: { id: volunteerId }
    });

    if (!existingVolunteer) {
      return NextResponse.json(
        { error: 'Volunteer experience not found' },
        { status: 404 });
    }

    if (existingVolunteer.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.profileVolunteer.delete({
      where: { id: volunteerId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting volunteer experience:', error);
    return NextResponse.json(
        { error: 'Failed to delete volunteer experience' },
        { status: 500 });
  }
}

// QA remediation (PATCH): volunteering date validation.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ volunteerId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { volunteerId } = await params;
    const body = await req.json();
    const validated = updateVolunteerSchema.parse(body);

    // Get user's profile
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    // Check if volunteer experience exists and belongs to user
    const existingVolunteer = await prisma.profileVolunteer.findUnique({
      where: { id: volunteerId }
    });

    if (!existingVolunteer) {
      return NextResponse.json(
        { error: 'Volunteer experience not found' },
        { status: 404 });
    }

    if (existingVolunteer.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    // Build update data
    if (!validDateRange(validated.startDate === undefined ? existingVolunteer.startDate : validated.startDate, (validated.currentlyVolunteering ?? existingVolunteer.currentlyVolunteering) ? null : (validated.endDate === undefined ? existingVolunteer.endDate : validated.endDate))) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const updateData: any = {};
    if (validated.role !== undefined) updateData.role = validated.role;
    if (validated.organization !== undefined) updateData.organization = validated.organization;
    if (validated.cause !== undefined) updateData.cause = validated.cause || null;
    if (validated.startDate !== undefined) {
      updateData.startDate = validated.startDate ? new Date(validated.startDate) : null;
    }
    if (validated.endDate !== undefined) {
      updateData.endDate = validated.endDate ? new Date(validated.endDate) : null;
    }
    if (validated.currentlyVolunteering !== undefined) updateData.currentlyVolunteering = validated.currentlyVolunteering;
    if (validated.description !== undefined) updateData.description = validated.description || null;

    if (validated.currentlyVolunteering ?? existingVolunteer.currentlyVolunteering) updateData.endDate = null;
    const updated = await prisma.profileVolunteer.update({
      where: { id: volunteerId },

      data: updateData
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating volunteer experience:', error);
    return NextResponse.json(
        { error: 'Failed to update volunteer experience' },
        { status: 500 });
  }
}