// Custom Profile URL (vanity URL)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { customUrl } = await req.json();

  if (!customUrl) {
    return NextResponse.json(
        { error: 'Custom URL required' },
        { status: 400 });
  }

  // Validate format (alphanumeric, dashes, 3-100 chars)
  const urlRegex = /^[a-zA-Z0-9-]{3,100}$/;
  if (!urlRegex.test(customUrl)) {
    return NextResponse.json(
        { error: 'Invalid format. Use only letters, numbers, and dashes (3-100 characters)' },
        { status: 400 });
  }

  // Check if URL is taken
  const existing = await prisma.profile.findFirst({
    where: {
      customUrl: customUrl.toLowerCase(),
      userId: { not: session.user.id }
    }
  });

  if (existing) {
    return NextResponse.json(
        { error: 'This URL is already taken' },
        { status: 400 });
  }

  const profile = await prisma.profile.update({
    where: { userId: session.user.id },

    data: {
      customUrl: customUrl.toLowerCase()
    }
  });

  return NextResponse.json({
    success: true,
    customUrl: profile.customUrl,
    profileUrl: `https://mxlinkin.com/in/${profile.customUrl}`
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const customUrl = searchParams.get('url');

  if (!customUrl) {
    return NextResponse.json(
        { error: 'URL parameter required' },
        { status: 400 });
  }

  const profile = await prisma.profile.findFirst({
    where: { customUrl: customUrl.toLowerCase() },
    include: {
      user: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  if (!profile) {
    return NextResponse.json({ available: true });
  }

  return NextResponse.json({ 
    available: false,
    user: profile.user
  });
}
