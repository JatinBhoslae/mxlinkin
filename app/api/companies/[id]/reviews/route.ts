// Company Reviews API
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
  const { rating, title, pros, cons, isCurrentEmployee, jobTitle } = await req.json();

  if (!rating || !title || rating < 1 || rating > 5) {
    return NextResponse.json(
        { error: 'Valid rating (1-5) and title required' },
        { status: 400 });
  }

  // Check if company exists
  const company = await prisma.company.findUnique({
    where: { id: companyId }
  });

  if (!company) {
    return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 });
  }

  // Check if user already reviewed this company
  const existingReview = await prisma.companyReview.findFirst({
    where: {
      companyId,
      userId: session.user.id
    }
  });

  if (existingReview) {
    return NextResponse.json(
        { error: 'You have already reviewed this company' },
        { status: 400 });
  }

  const review = await prisma.companyReview.create({
    data: {
      id: crypto.randomUUID(),
      companyId,
      userId: session.user.id,
      rating,
      title,
      pros,
      cons,
      isCurrentEmployee: isCurrentEmployee || false,
      jobTitle,
      verified: false, // Admin can verify later
    }
  });

  return NextResponse.json(review);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: companyId } = await params;
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);
  const skip = (page - 1) * limit;

  const reviews = await prisma.companyReview.findMany({
    where: { companyId },

    orderBy: { createdAt: 'desc' },
    skip,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          profile: {
            select: {
              photoUrl: true,
              headline: true
            }
          }
        }
      }
    }
  });

  const total = await prisma.companyReview.count({
    where: { companyId }
  });

  const avgRating = await prisma.companyReview.aggregate({
    where: { companyId },
    _avg: {
      rating: true
    }
  });

  return NextResponse.json({
    reviews,
    total,
    page,
    limit,
    hasMore: skip + reviews.length < total,
    averageRating: avgRating._avg.rating || 0
  });
}
