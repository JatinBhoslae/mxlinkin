// QA remediation: profile discovery and visibility preferences.
import { viewerPrivacy } from '@/lib/qa-privacy'
import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/search - Global search across all content types
// QA remediation (GET): profile discovery and visibility preferences.
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");
    const type = searchParams.get("type"); // 'all', 'people', 'jobs', 'posts', 'companies', 'courses', 'groups'
    const limit = parseInt(searchParams.get("limit") || "10");

    if (!q || q.trim().length < 2) {
      return NextResponse.json(
        { error: "Search query must be at least 2 characters" },
        { status: 400 }
      );
    }

    const results: any = {
      query: q,
      results: {}
    };

    const searchTerm = q.trim();
    const viewer = (await auth())?.user?.id;

    // Search People
    if (!type || type === "all" || type === "people") {
      const people = await prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: "insensitive" } },
            {
              profile: {
                headline: { contains: searchTerm, mode: "insensitive" }
              }
            }
          ],
          status: "ACTIVE"
        },
        include: {
          profile: {
            select: {
              headline: true,
              location: true
            }
          }
        },

        take: limit
      });

      // QA: filter restricted people and redact private profile fields from search results.
      const accessible = await Promise.all(people.map(async user => { const access = await viewerPrivacy(user.id,viewer); return access.canView && (access.own || access.settings?.appearsInSearch !== false) ? {id:user.id,name:user.name,image:access.allows(access.extra.photoVisibility)?user.image:null,headline:user.profile?.headline,location:access.allows(access.extra.locationVisibility)?user.profile?.location:null}:null }))
      results.results.people = accessible.filter(Boolean);
    }

    // Search Jobs
    if (!type || type === "all" || type === "jobs") {
      const jobs = await prisma.job.findMany({
        where: {
          OR: [
            { title: { contains: searchTerm, mode: "insensitive" } },
            { company: { contains: searchTerm, mode: "insensitive" } },
            { description: { contains: searchTerm, mode: "insensitive" } },
            { requiredSkills: { has: searchTerm } }
          ],
          status: "OPEN"
        },
        include: {
          poster: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        },
        take: limit,
        orderBy: { createdAt: "desc" }
      });
      results.results.jobs = jobs;
    }

    // Search Posts
    if (!type || type === "all" || type === "posts") {
      const posts = await prisma.post.findMany({
        where: {
          content: { contains: searchTerm, mode: "insensitive" }
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: {
                  headline: true
                }
              }
            }
          },
          _count: {
            select: {
              reactions: true,
              comments: true,
              shares: true
            }
          }
        },
        take: limit,
        orderBy: { createdAt: "desc" }
      });
      results.results.posts = posts.map((post) => ({
        id: post.id,
        content: post.content,
        author: post.author,
        createdAt: post.createdAt,
        reactions: post._count.reactions,
        comments: post._count.comments,
        shares: post._count.shares
      }));
    }

    // Search Companies
    if (!type || type === "all" || type === "companies") {
      const companies = await prisma.company.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: "insensitive" } },
            { description: { contains: searchTerm, mode: "insensitive" } },
            { industry: { contains: searchTerm, mode: "insensitive" } },
            { specialties: { has: searchTerm } }
          ]
        },
        include: {
          _count: {
            select: {
              followers: true,
              jobs: { where: { status: "OPEN" } }
            }
          }
        },
        take: limit
      });

      results.results.companies = companies;
    }

    // Search Courses
    if (!type || type === "all" || type === "courses") {
      const courses = await prisma.course.findMany({
        where: {
          OR: [
            { title: { contains: searchTerm, mode: "insensitive" } },
            { description: { contains: searchTerm, mode: "insensitive" } },
            { category: { contains: searchTerm, mode: "insensitive" } }
          ]
        },
        include: {
          instructor: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        },
        take: limit
      });

      results.results.courses = courses;
    }

    // Search Groups
    if (!type || type === "all" || type === "groups") {
      const groups = await prisma.group.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: "insensitive" } },
            { description: { contains: searchTerm, mode: "insensitive" } }
          ],
          deletedAt: null
        },
        include: {
          _count: {
            select: {
              members: true,
              posts: true
            }
          }
        },
        take: limit
      });

      results.results.groups = groups;
    }

    // Calculate total results
    results.totalResults = Object.values(results.results).reduce(
      (acc: number, arr: any) => acc + (Array.isArray(arr) ? arr.length : 0),
      0
    );

    return NextResponse.json(results);
  } catch (error) {
    console.error("Error performing search:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
