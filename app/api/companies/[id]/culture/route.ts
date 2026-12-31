// Company Culture Section
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: companyId } = await params;
  const { values, perks, workLifeBalance, diversity, photos } = await req.json();

  // Check if user is admin of this company
  const isAdmin = await prisma.companyAdmin.findFirst({
    where: {
      companyId,
      userId: session.user.id
    }
  });

  if (!isAdmin) {
    return NextResponse.json(
        { error: 'Must be company admin' },
        { status: 403 });
  }

  const culture = await prisma.companyCulture.upsert({
    where: { companyId },
    update: {
      valuesStatement: values ?? undefined,
      workLifeBalance: typeof workLifeBalance === 'number' ? workLifeBalance : undefined,
      diversityScore: typeof diversity === 'number' ? diversity : undefined,
      culturePhotos: Array.isArray(photos) ? photos : undefined,
      workEnvironment: typeof perks === 'string' ? perks : Array.isArray(perks) ? perks.join(', ') : undefined,
    },
    create: {
      companyId,
      valuesStatement: values ?? null,
      workLifeBalance: typeof workLifeBalance === 'number' ? workLifeBalance : null,
      diversityScore: typeof diversity === 'number' ? diversity : null,
      culturePhotos: Array.isArray(photos) ? photos : [],
      workEnvironment: typeof perks === 'string' ? perks : Array.isArray(perks) ? perks.join(', ') : null,
    },
    include: { testimonials: true },
  });

  return NextResponse.json(culture);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: companyId } = await params;

  const culture = await prisma.companyCulture.findUnique({
    where: { companyId },
    include: { testimonials: { include: { user: { select: { id: true, name: true, image: true } } } } },
  });

  if (!culture) {
    return NextResponse.json({
      companyId,
      valuesStatement: null,
      workLifeBalance: null,
      diversityScore: null,
      culturePhotos: [],
      workEnvironment: null,
      testimonials: [],
    });
  }

  return NextResponse.json(culture);
}
