// Honors & Awards API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const honorSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  issuer: z.string().min(1, 'Issuer is required'),
  issueDate: z.string().optional(),
  description: z.string().optional()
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
    const validated = honorSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    const honor = await prisma.profileHonor.create({
      data: {
        profileId: profile.id,
        title: validated.title,
        issuer: validated.issuer,
        issueDate: validated.issueDate ? new Date(validated.issueDate) : null,
        description: validated.description || null
      }
    });

    return NextResponse.json(honor, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating honor:', error);
    return NextResponse.json(
        { error: 'Failed to create honor' },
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

    const honors = await prisma.profileHonor.findMany({
      where: { profileId: profile.id },

      orderBy: { issueDate: 'desc' }
    });

    return NextResponse.json(honors, { status: 200 });
  } catch (error) {
    console.error('Error fetching honors:', error);
    return NextResponse.json(
        { error: 'Failed to fetch honors' },
        { status: 500 });
  }
}
