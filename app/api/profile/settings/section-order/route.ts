// Profile Section Ordering
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const settings = await prisma.profileSettings.findUnique({
    where: { userId: session.user.id }
  });

  const defaultOrder = [
    'about',
    'experience',
    'education',
    'skills',
    'recommendations',
    'certifications',
    'projects',
    'volunteer',
    'publications',
    'patents',
    'honors',
    'languages',
  ];

  return NextResponse.json({
    sectionOrder: settings?.sectionOrder || defaultOrder
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { sectionOrder } = await req.json();

  if (!Array.isArray(sectionOrder)) {
    return NextResponse.json(
        { error: 'Section order must be an array' },
        { status: 400 });
  }

  const settings = await prisma.profileSettings.upsert({
    where: { userId: session.user.id },
    create: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      sectionOrder
    },
    update: {
      sectionOrder
    }
  });

  return NextResponse.json({
    success: true,
    sectionOrder: settings.sectionOrder
  });
}
