import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import {
  calculateLeadScore,
  calculateSeniorityLevel,
  detectBuyingSignals,
  type LeadScoringFactors
} from "@/lib/leadScoring";

// GET /api/sales/leads - Get all saved leads
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const url = new URL(req.url);
    const status = url.searchParams.get("status") || undefined;
    const priority = url.searchParams.get("priority") || undefined;
    const query = url.searchParams.get("query") || undefined;
    const location = url.searchParams.get("location") || undefined;
    const tag = url.searchParams.get("tag") || undefined;
    const minScore = parseInt(url.searchParams.get("minScore") || "0");
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const offset = parseInt(url.searchParams.get("offset") || "0");

    const whereClause: Prisma.LeadWhereInput = {
      savedById: session.user.id
    };
    const andConditions: Prisma.LeadWhereInput[] = [];

    if (status) {
      whereClause.status = status;
    }

    if (priority) {
      whereClause.priority = priority;
    }

    if (minScore > 0) {
      whereClause.score = { gte: minScore };
    }

    if (tag) {
      whereClause.tags = { has: tag };
    }

    if (query) {
      andConditions.push({
        OR: [
          { user: { name: { contains: query, mode: "insensitive" } } },
          { user: { email: { contains: query, mode: "insensitive" } } },
          {
            user: {
              profile: {
                headline: { contains: query, mode: "insensitive" }
              }
            }
          }
        ]
      });
    }

    if (location) {
      andConditions.push({
        user: {
          profile: {
            location: { contains: location, mode: "insensitive" }
          }
        }
      });
    }

    if (andConditions.length > 0) {
      whereClause.AND = andConditions;
    }

    const leads = await prisma.lead.findMany({
      where: whereClause,
      take: limit,
      skip: offset,
      orderBy: { score: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true,
                experiences: {
                  where: { isCurrent: true },
                  select: {
                    title: true,
                    company: true
                  },
                  take: 1
                }
              }
            }
          }
        },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 5
        }
      }
    });

    const total = await prisma.lead.count({
      where: whereClause
    });

    return NextResponse.json({
      leads: leads.map((lead) => ({
        id: lead.id,
        userId: lead.userId,
        name: lead.user.name,
        email: lead.user.email,
        image: lead.user.image,
        headline: lead.title || lead.user.profile?.headline || null,
        location: lead.location || lead.user.profile?.location || null,
        currentTitle: lead.title || lead.user.profile?.experiences?.[0]?.title || null,
        currentCompany: lead.company || lead.user.profile?.experiences?.[0]?.company || null,
        title: lead.title || lead.user.profile?.experiences?.[0]?.title || null,
        company: lead.company || lead.user.profile?.experiences?.[0]?.company || null,
        notes: lead.notes,
        status: lead.status,
        tags: lead.tags,
        score: lead.score,
        scoreGrade: lead.scoreGrade,
        priority: lead.priority,
        buyingSignals: lead.buyingSignals,
        lastContactedAt: lead.lastContactedAt,
        lastScoredAt: lead.lastScoredAt,
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
        recentActivities: lead.activities,
        user: {
          name: lead.user.name,
          email: lead.user.email,
          image: lead.user.image,
        }
      })),
      total,
      hasMore: offset + leads.length < total
    });
  } catch (error) {
    console.error("Error fetching leads:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

// POST /api/sales/leads - save a user as a lead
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
      userId: rawUserId,
      name,
      email,
      title,
      company,
      location,
      industry,
      notes,
      status,
      priority,
      tags,
    } = body;

    let userId = rawUserId;

    if (!userId && !name && !email) {
      return NextResponse.json(
        { error: "Lead name or userId is required" },
        { status: 400 }
      );
    }

    let targetUser: any = null;

    if (userId) {
      targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          profile: {
            select: {
              headline: true,
              location: true,
              bio: true,
              skills: {
                select: { name: true }
              },
              experiences: {
                where: { isCurrent: true },
                select: {
                  title: true,
                  company: true,
                  startDate: true
                },
                take: 1
              },
              educations: {
                select: {
                  school: true,
                  degree: true
                },
                take: 1
              }
            }
          },
          posts: {
            select: { createdAt: true },
            orderBy: { createdAt: "desc" },
            take: 10
          },
          _count: {
            select: {
              connections: true
            }
          }
        }
      });
    } else {
      // Find existing user by email or name, or create a prospect user
      if (email && email.trim()) {
        targetUser = await prisma.user.findUnique({
          where: { email: email.trim().toLowerCase() },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true,
                bio: true,
                skills: { select: { name: true } },
                experiences: {
                  where: { isCurrent: true },
                  select: { title: true, company: true, startDate: true },
                  take: 1
                },
                educations: { select: { school: true, degree: true }, take: 1 }
              }
            },
            posts: {
              select: { createdAt: true },
              orderBy: { createdAt: "desc" },
              take: 10
            },
            _count: { select: { connections: true } }
          }
        });
      }

      if (!targetUser && name && name.trim()) {
        targetUser = await prisma.user.findFirst({
          where: { name: { equals: name.trim(), mode: "insensitive" } },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true,
                bio: true,
                skills: { select: { name: true } },
                experiences: {
                  where: { isCurrent: true },
                  select: { title: true, company: true, startDate: true },
                  take: 1
                },
                educations: { select: { school: true, degree: true }, take: 1 }
              }
            },
            posts: {
              select: { createdAt: true },
              orderBy: { createdAt: "desc" },
              take: 10
            },
            _count: { select: { connections: true } }
          }
        });
      }

      if (!targetUser) {
        const leadName = (name || "New Lead").trim();
        const safeSlug = leadName.toLowerCase().replace(/[^a-z0-9]/g, "");
        const fallbackEmail = email?.trim().toLowerCase() || `prospect_${safeSlug || "lead"}_${Date.now()}@prospects.mxlinkin.com`;

        targetUser = await prisma.user.create({
          data: {
            name: leadName,
            email: fallbackEmail,
            profile: {
              create: {
                headline: title?.trim() || "Sales Prospect",
                location: location?.trim() || null,
                experiences: (company || title) ? {
                  create: [{
                    title: title?.trim() || "Professional",
                    company: company?.trim() || "Company",
                    isCurrent: true,
                    startDate: new Date(),
                  }]
                } : undefined
              }
            }
          },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true,
                bio: true,
                skills: { select: { name: true } },
                experiences: {
                  where: { isCurrent: true },
                  select: { title: true, company: true, startDate: true },
                  take: 1
                },
                educations: { select: { school: true, degree: true }, take: 1 }
              }
            },
            posts: {
              select: { createdAt: true },
              orderBy: { createdAt: "desc" },
              take: 10
            },
            _count: { select: { connections: true } }
          }
        });
      }

      userId = targetUser.id;
    }

    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 });
    }

    // Calculate lead score
    const currentExp = targetUser.profile?.experiences?.[0];
    const targetPosts = targetUser.posts || [];
    const recentPosts = targetPosts.filter(
      (p: any) =>
        new Date(p.createdAt) >
        new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
    );
    const daysSinceLastPost = targetPosts[0]
      ? Math.floor(
          (Date.now() - new Date(targetPosts[0].createdAt).getTime()) /
            (1000 * 60 * 60 * 24)
        )
      : 999;

    const scoringFactors: LeadScoringFactors = {
      hasPhoto: !!targetUser.image,
      hasHeadline: !!targetUser.profile?.headline,
      hasExperience: !!targetUser.profile?.experiences?.length,
      hasEducation: !!targetUser.profile?.educations?.length,
      hasSkills: !!targetUser.profile?.skills?.length,
      recentActivity: daysSinceLastPost,
      postFrequency: recentPosts.length,
      engagementRate: Math.min(100, recentPosts.length * 10),
      connectionCount: targetUser._count?.connections ?? 0,
      mutualConnections: 0,
      titleMatch: 0,
      industryMatch: 0,
      seniorityLevel: calculateSeniorityLevel((title || currentExp?.title) || null)
    };

    const leadScore = calculateLeadScore(scoringFactors);

    const buyingSignals = detectBuyingSignals({
      recentJobChange: currentExp
        ? new Date(currentExp.startDate) >
          new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        : false,
      recentEngagement: recentPosts.length
    });

    // Check if lead already exists
    const existing = await prisma.lead.findUnique({
      where: {
        userId_savedById: {
          userId,
          savedById: session.user.id
        }
      }
    });

    if (existing) {
      return NextResponse.json(
        { error: "This lead is already saved in your list" },
        { status: 409 }
      );
    }

    const leadTitle = title?.trim() || currentExp?.title || targetUser.profile?.headline || null;
    const leadCompany = company?.trim() || currentExp?.company || null;
    const leadLocation = location?.trim() || targetUser.profile?.location || null;
    const leadIndustry = industry?.trim() || null;
    const leadStatus = status ? status.toLowerCase().trim() : "new";
    const leadPriority = priority ? priority.toLowerCase().trim() : (leadScore.priority || "warm");
    const leadTags = Array.isArray(tags)
      ? tags
      : (typeof tags === 'string' && tags ? tags.split(',').map((t: string) => t.trim()).filter(Boolean) : []);

    // Create lead
    const lead = await prisma.lead.create({
      data: {
        userId,
        savedById: session.user.id,
        title: leadTitle,
        company: leadCompany,
        location: leadLocation,
        industry: leadIndustry,
        notes: notes ? notes.trim() : null,
        status: leadStatus,
        tags: leadTags,
        score: leadScore.total || 65,
        scoreGrade: leadScore.grade || 'B',
        priority: leadPriority,
        buyingSignals: buyingSignals as any,
        lastScoredAt: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true,
                experiences: {
                  where: { isCurrent: true },
                  take: 1
                }
              }
            }
          }
        }
      }
    });

    const formattedLead = {
      id: lead.id,
      userId: lead.userId,
      name: lead.user.name,
      email: lead.user.email,
      image: lead.user.image,
      headline: lead.title || lead.user.profile?.headline || null,
      location: lead.location || lead.user.profile?.location || null,
      currentTitle: lead.title || lead.user.profile?.experiences?.[0]?.title || null,
      currentCompany: lead.company || lead.user.profile?.experiences?.[0]?.company || null,
      title: lead.title || lead.user.profile?.experiences?.[0]?.title || null,
      company: lead.company || lead.user.profile?.experiences?.[0]?.company || null,
      notes: lead.notes,
      status: lead.status,
      tags: lead.tags,
      score: lead.score,
      scoreGrade: lead.scoreGrade,
      priority: lead.priority,
      buyingSignals: lead.buyingSignals,
      lastContactedAt: lead.lastContactedAt,
      lastScoredAt: lead.lastScoredAt,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt,
      user: {
        name: lead.user.name,
        email: lead.user.email,
        image: lead.user.image,
      }
    };

    return NextResponse.json({
      lead: formattedLead,
      ...formattedLead
    }, { status: 201 });
  } catch (error) {
    console.error("Error creating lead:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
