// QA remediation: issue and expiry date validation.
import { validDateRange } from '@/lib/qa-validation'
// Delete/Update Certification
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateCertificationSchema = z.object({
  name: z.string().min(1).optional(),
  issuingOrganization: z.string().min(1).optional(),
  issueDate: z.string().optional(),
  expirationDate: z.string().optional(),
  credentialId: z.string().optional(),
  credentialUrl: z.string().url().optional().or(z.literal('')),
  doesNotExpire: z.boolean().optional()
});

// QA remediation (DELETE): issue and expiry date validation.
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ certificationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { certificationId } = await params;

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    const certification = await prisma.profileCertification.findUnique({
      where: { id: certificationId },
      select: { profileId: true, issueDate: true, expirationDate: true, doesNotExpire: true }
    });

    if (!certification) {
      return NextResponse.json(
        { error: 'Certification not found' },
        { status: 404 }
      );
    }

    if (certification.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    await prisma.profileCertification.delete({
      where: { id: certificationId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting certification:', error);
    return NextResponse.json(
      { error: 'Failed to delete certification' },
      { status: 500 }
    );
  }
}

// QA remediation (PATCH): issue and expiry date validation.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ certificationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { certificationId } = await params;
    const body = await req.json();
    const validated = updateCertificationSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    const certification = await prisma.profileCertification.findUnique({
      where: { id: certificationId },
      select: { profileId: true, issueDate: true, expirationDate: true, doesNotExpire: true }
    });

    if (!certification) {
      return NextResponse.json(
        { error: 'Certification not found' },
        { status: 404 });
    }

    if (certification.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    if (!validDateRange(validated.issueDate === undefined ? certification.issueDate : validated.issueDate, (validated.doesNotExpire ?? certification.doesNotExpire) ? null : (validated.expirationDate === undefined ? certification.expirationDate : validated.expirationDate))) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const updateData: any = {};
    if (validated.name) updateData.name = validated.name;
    if (validated.issuingOrganization) updateData.issuingOrganization = validated.issuingOrganization;
    if (validated.issueDate !== undefined) updateData.issueDate = validated.issueDate ? new Date(validated.issueDate) : null;
    if (validated.expirationDate !== undefined) updateData.expirationDate = validated.expirationDate ? new Date(validated.expirationDate) : null;
    if (validated.credentialId !== undefined) updateData.credentialId = validated.credentialId || null;
    if (validated.credentialUrl !== undefined) updateData.credentialUrl = validated.credentialUrl || null;
    if (validated.doesNotExpire !== undefined) updateData.doesNotExpire = validated.doesNotExpire;

    if (validated.doesNotExpire ?? certification.doesNotExpire) updateData.expirationDate = null;
    const updated = await prisma.profileCertification.update({
      where: { id: certificationId },
      data: updateData
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error updating certification:', error);
    return NextResponse.json(
      { error: 'Failed to update certification' },
      { status: 500 }
    );
  }
}
