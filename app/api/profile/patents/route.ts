// Patents API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const patentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  patentOffice: z.string().min(1, 'Patent office is required'),
  patentNumber: z.string().min(1, 'Patent number is required'),
  issueDate: z.string().optional(),
  applicationNumber: z.string().optional(),
  description: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  inventors: z.string().optional(),
  status: z.string().optional()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = patentSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    const patent = await prisma.profilePatent.create({
      data: {
        profileId: profile.id,
        title: validated.title,
        patentOffice: validated.patentOffice,
        patentNumber: validated.patentNumber,
        issueDate: validated.issueDate ? new Date(validated.issueDate) : null,
        applicationNumber: validated.applicationNumber || null,
        description: validated.description || null,
        url: validated.url || null,
        inventors: validated.inventors || null,
        status: validated.status || 'Issued'
      }
    });

    return NextResponse.json(patent, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating patent:', error);
    return NextResponse.json(
        { error: 'Failed to create patent' },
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

    const patents = await prisma.profilePatent.findMany({
      where: { profileId: profile.id },

      orderBy: { issueDate: 'desc' }
    });

    return NextResponse.json(patents, { status: 200 });
  } catch (error) {
    console.error('Error fetching patents:', error);
    return NextResponse.json(
        { error: 'Failed to fetch patents' },
        { status: 500 });
  }
}
