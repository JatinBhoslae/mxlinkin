// QA remediation: issue and expiry date validation.
import { validDateRange } from '@/lib/qa-validation'
// Certifications API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const certificationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  issuingOrganization: z.string().min(1, 'Issuing organization is required'),
  issueDate: z.string().optional(),
  expirationDate: z.string().optional(),
  credentialId: z.string().optional(),
  credentialUrl: z.string().url().optional().or(z.literal('')),
  doesNotExpire: z.boolean().optional()
});

// QA remediation (POST): issue and expiry date validation.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = certificationSchema.parse(body);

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

    if (!validDateRange(validated.issueDate, validated.doesNotExpire ? null : validated.expirationDate)) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const certification = await prisma.profileCertification.create({
      data: {
        profileId: profile.id,
        name: validated.name,
        issuingOrganization: validated.issuingOrganization,
        issueDate: validated.issueDate ? new Date(validated.issueDate) : null,
        expirationDate: !validated.doesNotExpire && validated.expirationDate ? new Date(validated.expirationDate) : null,
        credentialId: validated.credentialId || null,
        credentialUrl: validated.credentialUrl || null,
        doesNotExpire: validated.doesNotExpire || false
      }
    });

    return NextResponse.json(certification, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating certification:', error);
    return NextResponse.json(
        { error: 'Failed to create certification' },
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

    const certifications = await prisma.profileCertification.findMany({
      where: { profileId: profile.id },

      orderBy: { issueDate: 'desc' }
    });

    return NextResponse.json(certifications, { status: 200 });
  } catch (error) {
    console.error('Error fetching certifications:', error);
    return NextResponse.json(
        { error: 'Failed to fetch certifications' },
        { status: 500 });
  }
}
