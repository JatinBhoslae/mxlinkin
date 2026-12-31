import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/api-auth";

/**
 * POST /api/companies/compare
 * Compare multiple companies side-by-side
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const bodySchema = z.object({
    companyIds: z.array(z.string()).min(2).max(5), // Compare 2-5 companies
  });

  const body = await req.json();
  const validation = bodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
        { error: "Invalid request. Provide 2-5 company IDs.", details: validation.error.issues },
        { status: 400 }
      );
  }

  const { companyIds } = validation.data;

  // Fetch companies with all relevant data
  const companies = await prisma.company.findMany({
    where: {
      id: { in: companyIds }
    },
    include: {
      _count: {
        select: {
          followers: true,
          jobs: true
        }
      },
      jobs: {
        where: {
          status: "OPEN"
        },
        select: {
          id: true,
          location: true,
          employmentType: true
        },
        take: 5
      }
    }
  });

  // Fetch reviews separately
  const companyReviews = await Promise.all(
    companyIds.map(async (companyId) => {
      const reviews = await prisma.companyReview.findMany({
        where: { companyId },
        select: {
          rating: true
        }
      });
      return { companyId, reviews };
    })
  );

  // Calculate average ratings for each company
  const comparisons = companies.map((company) => {
    const reviewData = companyReviews.find(r => r.companyId === company.id);
    const reviews = reviewData?.reviews || [];
    const reviewCount = reviews.length;

    const averageRatings = reviewCount > 0
      ? {
          overall: reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
        }
      : null;

    return {
      id: company.id,
      name: company.name,
      industry: company.industry,
      size: company.companySize,
      logoUrl: company.logoUrl,
      website: company.website,
      followerCount: company._count.followers,
      activeJobCount: company._count.jobs,
      reviewCount: reviewCount,
      ratings: averageRatings,
      openJobs: company.jobs,
      description: company.description,
      location: company.location
    };
  });

  return NextResponse.json({
    comparisons,
    comparedAt: new Date()
  });
}

/**
 * GET /api/companies/compare/suggestions
 * Get suggested companies to compare based on user's interests
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const industry = searchParams.get("industry");
  const size = searchParams.get("size");

  // Get companies the user is following
  const userFollowing = await prisma.companyFollower.findMany({
    where: { userId: session.user.id },
    select: { companyId: true }
  });

  const followingIds = userFollowing.map((f) => f.companyId);

  // Find similar companies
  const suggestions = await prisma.company.findMany({
    where: {
      id: { notIn: followingIds },
      ...(industry && { industry }),
      ...(size && { companySize: size })
    },
    include: {
      _count: {
        select: {
          followers: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 10
  });

  return NextResponse.json({ suggestions });
}
