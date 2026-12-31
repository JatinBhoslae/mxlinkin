// Publications API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const publicationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  publisher: z.string().min(1, 'Publisher is required'),
  publicationDate: z.string().optional(),
  publicationUrl: z.string().url().optional().or(z.literal('')),
  description: z.string().optional(),
  authors: z.string().optional()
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
    const validated = publicationSchema.parse(body);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    const publication = await prisma.profilePublication.create({
      data: {
        profileId: profile.id,
        title: validated.title,
        publisher: validated.publisher,
        publicationDate: validated.publicationDate ? new Date(validated.publicationDate) : null,
        publicationUrl: validated.publicationUrl || null,
        description: validated.description || null,
        authors: validated.authors || null
      }
    });

    return NextResponse.json(publication, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating publication:', error);
    return NextResponse.json(
        { error: 'Failed to create publication' },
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

    const publications = await prisma.profilePublication.findMany({
      where: { profileId: profile.id },

      orderBy: { publicationDate: 'desc' }
    });

    return NextResponse.json(publications, { status: 200 });
  } catch (error) {
    console.error('Error fetching publications:', error);
    return NextResponse.json(
        { error: 'Failed to fetch publications' },
        { status: 500 });
  }
}