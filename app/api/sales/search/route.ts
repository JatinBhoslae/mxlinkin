import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";

// GET /api/sales/search - advanced lead search with filters
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { searchParams } = new URL(req.url);

    // Extract filter parameters
    const search = searchParams.get("search");
    const location = searchParams.get("location");
    const seniority = searchParams.get("seniority");
    const companySize = searchParams.get("companySize");
    const jobFunction = searchParams.get("function");
    const hasActivity = searchParams.get("hasActivity") === "true";
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    // Build where clause
    const profileWhere: Prisma.ProfileWhereInput = {};
    const experienceFilters: Prisma.ExperienceWhereInput[] = [];

    const where: Prisma.UserWhereInput = {};

    // Text search across multiple fields
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        {
          profile: {
            headline: { contains: search, mode: "insensitive" }
          }
        },
        {
          profile: {
            experiences: {
              some: {
                OR: [
                  { title: { contains: search, mode: "insensitive" } },
                  { company: { contains: search, mode: "insensitive" } }
                ]
              }
            }
          }
        }
      ];
    }

    // Location filter
    if (location) {
      profileWhere.location = { contains: location, mode: "insensitive" };
    }

    // Seniority filter (via current experience title)
    if (seniority) {
      experienceFilters.push({
        isCurrent: true,
        title: { contains: seniority, mode: "insensitive" }
      });
    }

    // Job function filter
    if (jobFunction) {
      experienceFilters.push({
        isCurrent: true,
        title: { contains: jobFunction, mode: "insensitive" }
      });
    }

    if (experienceFilters.length) {
      profileWhere.experiences = { some: { AND: experienceFilters } };
    }

    // Company size filter (requires experience data)
    // This is a simplified version - in production, you'd have company data
    if (companySize) {
      // Add logic based on your company model
    }

    if (Object.keys(profileWhere).length) {
      where.profile = { is: profileWhere };
    }

    // Find users matching criteria
    const users = await prisma.user.findMany({
      where,
      include: {
        profile: {
          select: {
            headline: true,
            location: true,
            bio: true,
            experiences: {
              where: { isCurrent: true },
              select: {
                id: true,
                title: true,
                company: true,
                location: true,
                startDate: true
              },
              orderBy: { startDate: "desc" },
              take: 1
            }
          }
        },
        savedLeads: {
          where: {
            savedById: session.user.id
          },
          select: {
            id: true,
            tags: true,
            lastContactedAt: true
          }
        },
        ...(hasActivity && {
          savedLeads: {
            where: {
              savedById: session.user.id,
              activities: {
                some: {}
              }
            }
          }
        })
      },

      skip: offset,
      take: limit
    });

    // Get total count
    const total = await prisma.user.count({ where });

    return NextResponse.json({
      results: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        headline: user.profile?.headline,
        location: user.profile?.location,
        currentExperience: user.profile?.experiences[0] || null,
        savedLead: user.savedLeads[0] || null,
        isSaved: user.savedLeads.length > 0
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    });
  } catch (error) {
    console.error("Error searching leads:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
