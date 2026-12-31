// QA remediation: company records, real posts/jobs/people and image handling.
import { validFounded, validImageReference, validWebsite } from '@/lib/qa-validation'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/companies - List companies with pagination and search
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");
    const industry = searchParams.get("industry");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    const where: any = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { industry: { contains: q, mode: "insensitive" } }
      ];
    }

    if (industry) {
      where.industry = industry;
    }

    const session = await auth();

    const [companies, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: {
          _count: {
            select: {
              followers: true,
              jobs: true,
              posts: true
            }
          },
          ...(session?.user?.id
            ? {
                followers: {
                  where: { userId: session.user.id },
                  select: { id: true }
                }
              }
            : {})
        },

        orderBy: { createdAt: "desc" },
        skip: offset,
        take: limit
      }),
      prisma.company.count({ where }),
    ]);

    const companiesWithFollowState = companies.map((company) => ({
      ...company,
      followers: undefined,
      isFollowing: Boolean(session?.user?.id && company.followers?.length)
    }));

    return NextResponse.json({
      companies: companiesWithFollowState,
      total,
      limit,
      offset
    });
  } catch (error) {
    console.error("Error fetching companies:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// POST /api/companies - Create a new company
// QA remediation (POST): company records, real posts/jobs/people and image handling.
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      tagline,
      description,
      industry,
      companySize,
      location,
      headquarters,
      founded,
      website,
      logoUrl,
      bannerUrl,
      specialties
    } = body;

    if (!validFounded(founded) || !validWebsite(website) || !validImageReference(logoUrl) || !validImageReference(bannerUrl)) return NextResponse.json({ error: 'Enter a valid founding year, website and direct image URL.' }, { status: 400 });
    for (const url of [logoUrl, bannerUrl]) { if (typeof url === 'string' && url.startsWith('/uploads/')) { const owned = await prisma.upload.findFirst({ where: { filepath: url, userId: session.user.id, fileType: 'image' }, select: { id: true } }); if (!owned) return NextResponse.json({ error: 'Invalid image upload.' }, { status: 400 }); } }
    if (!name) {
      return NextResponse.json(
        { error: "Company name is required" },
        { status: 400 }
      );
    }

    // Create company and assign creator as owner
    const company = await prisma.company.create({
      data: {
        name,
        tagline,
        description,
        industry,
        companySize,
        location,
        headquarters,
        founded,
        website,
        logoUrl,
        bannerUrl,
        specialties: specialties || [],
        admins: {
          create: {
            userId: session.user.id,
            role: "OWNER"
          }
        }
      },

      include: {
        _count: {
          select: {
            followers: true,
            jobs: true,
            posts: true
          }
        }
      }
    });

    return NextResponse.json({ company }, { status: 201 });
  } catch (error) {
    console.error("Error creating company:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
    );
  }
}
