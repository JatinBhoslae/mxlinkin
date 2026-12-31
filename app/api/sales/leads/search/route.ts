import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import {
  calculateLeadScore,
  calculateTitleMatch,
  calculateIndustryMatch,
  calculateSeniorityLevel,
  detectBuyingSignals,
  type LeadScoringFactors
} from "@/lib/leadScoring";

type SearchMode = "lead" | "account";

interface SearchFilters {
  keywords: string;
  location: string;
  title: string;
  company: string;
  industry: string;
  seniorityLevel: string;
  skills: string[];
  yearsExperience: string;
  companySize: string;
  companyType: string;
  recentlyActive: boolean;
  postingFrequency: string;
  connectionDegree: string;
  mutualConnections: number;
  country: string;
  state: string;
  city: string;
  school: string;
  degree: string;
  fieldOfStudy: string;
  profileLanguage: string;
  recentJobChange: boolean;
  openToWork: boolean;
  engagementLevel: string;
  minScore: number;
  priority: string;
  includeKeywords: string[];
  excludeKeywords: string[];
}

function parseFiltersFromParams(url: URL): SearchFilters {
  return {
    keywords: url.searchParams.get("keywords") || "",
    location: url.searchParams.get("location") || "",
    title: url.searchParams.get("title") || "",
    company: url.searchParams.get("company") || "",
    industry: url.searchParams.get("industry") || "",
    seniorityLevel: url.searchParams.get("seniorityLevel") || "",
    skills: url.searchParams.get("skills")?.split(",").filter(Boolean) || [],
    yearsExperience: url.searchParams.get("yearsExperience") || "",
    companySize: url.searchParams.get("companySize") || "",
    companyType: url.searchParams.get("companyType") || "",
    recentlyActive: url.searchParams.get("recentlyActive") === "true",
    postingFrequency: url.searchParams.get("postingFrequency") || "",
    connectionDegree: url.searchParams.get("connectionDegree") || "",
    mutualConnections: parseInt(url.searchParams.get("mutualConnections") || "0"),
    country: url.searchParams.get("country") || "",
    state: url.searchParams.get("state") || "",
    city: url.searchParams.get("city") || "",
    school: url.searchParams.get("school") || "",
    degree: url.searchParams.get("degree") || "",
    fieldOfStudy: url.searchParams.get("fieldOfStudy") || "",
    profileLanguage: url.searchParams.get("profileLanguage") || "",
    recentJobChange: url.searchParams.get("recentJobChange") === "true",
    openToWork: url.searchParams.get("openToWork") === "true",
    engagementLevel: url.searchParams.get("engagementLevel") || "",
    minScore: parseInt(url.searchParams.get("minScore") || "0"),
    priority: url.searchParams.get("priority") || "",
    includeKeywords:
      url.searchParams.get("includeKeywords")?.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean) || [],
    excludeKeywords:
      url.searchParams.get("excludeKeywords")?.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean) || [],
  };
}

function buildHaystackFromLead(lead: {
  name: string | null;
  email: string | null;
  headline: string | null;
  currentTitle: string | null;
  currentCompany: string | null;
  location: string | null;
  skills: string[];
}) {
  return [
    lead.name || "",
    lead.email || "",
    lead.headline || "",
    lead.currentTitle || "",
    lead.currentCompany || "",
    lead.location || "",
    lead.skills.join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

function applyIncludeExclude<T extends {
  name?: string | null;
  email?: string | null;
  headline?: string | null;
  currentTitle?: string | null;
  currentCompany?: string | null;
  location?: string | null;
  skills?: string[];
}>(
  leads: T[],
  filters: SearchFilters
) {
  if (!filters.includeKeywords.length && !filters.excludeKeywords.length) {
    return leads;
  }

  return leads.filter((lead) => {
    const haystack = buildHaystackFromLead({
      name: lead.name || null,
      email: lead.email || null,
      headline: lead.headline || null,
      currentTitle: lead.currentTitle || null,
      currentCompany: lead.currentCompany || null,
      location: lead.location || null,
      skills: lead.skills || [],
    });

    const includePass =
      filters.includeKeywords.length === 0 ||
      filters.includeKeywords.every((keyword) => haystack.includes(keyword));

    const excludePass = !filters.excludeKeywords.some((keyword) => haystack.includes(keyword));

    return includePass && excludePass;
  });
}

// GET /api/sales/leads/search - Advanced lead search with 20+ filters
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    // Check if user has Sales Navigator access
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { premiumTier: true, premiumExpiresAt: true }
    });

    // null expiry = lifetime / demo non-expiring Sales Navigator entitlement
    const hasAccess =
      user?.premiumTier === "SALES_NAVIGATOR" &&
      (!user?.premiumExpiresAt || new Date(user.premiumExpiresAt) > new Date());

    if (!hasAccess) {
      return NextResponse.json(
        { error: "Sales Navigator access required" },
        { status: 403 }
      );
    }

    const url = new URL(req.url);

    const mode = (url.searchParams.get("mode") || "lead") as SearchMode;
    const filters = parseFiltersFromParams(url);

    const limit = Math.min(parseInt(url.searchParams.get("limit") || "20"), 100);
    const offset = parseInt(url.searchParams.get("offset") || "0");
    const sortBy = url.searchParams.get("sortBy") || "score"; // score, relevance, recent
    const sortOrder = url.searchParams.get("sortOrder") || "desc";

    // Build dynamic where clause
    const whereClause: any = {
      status: { not: "SUSPENDED" }
    };

    // Keywords search (name, headline, bio)
    if (filters.keywords) {
      whereClause.OR = [
        { name: { contains: filters.keywords, mode: "insensitive" } },
        {
          profile: {
            headline: { contains: filters.keywords, mode: "insensitive" }
          }
        },
        {
          profile: {
            bio: { contains: filters.keywords, mode: "insensitive" }
          }
        }
      ];
    }

    // Location filter
    if (filters.location || filters.city || filters.state || filters.country) {
      const locationConditions: any[] = [];
      if (filters.location) {
        locationConditions.push({
          profile: {
            location: { contains: filters.location, mode: "insensitive" }
          }
        });
      }
      if (filters.city || filters.state || filters.country) {
        const locationParts = [];
        if (filters.city) locationParts.push(filters.city);
        if (filters.state) locationParts.push(filters.state);
        if (filters.country) locationParts.push(filters.country);
        locationConditions.push({
          profile: {
            location: {
              contains: locationParts.join(" "),
              mode: "insensitive"
            }
          }
        });
      }
      if (locationConditions.length > 0) {
        whereClause.AND = whereClause.AND || [];
        whereClause.AND.push({ OR: locationConditions });
      }
    }

    // Title filter
    if (filters.title) {
      whereClause.profile = whereClause.profile || {};
      whereClause.profile.headline = {
        contains: filters.title,
        mode: "insensitive"
      };
    }

    // Company filter
    if (filters.company) {
      whereClause.profile = whereClause.profile || {};
      whereClause.profile.experiences = {
        some: {
          company: { contains: filters.company, mode: "insensitive" },
          isCurrent: true
        }
      };
    }

    // Skills filter
    if (filters.skills.length > 0) {
      whereClause.profile = whereClause.profile || {};
      whereClause.profile.skills = {
        some: {
          name: { in: filters.skills, mode: "insensitive" }
        }
      };
    }

    // School filter
    if (filters.school) {
      whereClause.profile = whereClause.profile || {};
      whereClause.profile.educations = {
        some: {
          school: { contains: filters.school, mode: "insensitive" }
        }
      };
    }

    // Fetch users matching criteria
    const users = await prisma.user.findMany({
      where: whereClause,
      take: limit * 2, // Fetch more for filtering/scoring
      skip: offset,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        profile: {
          select: {
            headline: true,
            bio: true,
            location: true,
            skills: {
              select: { name: true },
              take: 10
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
                degree: true,
                fieldOfStudy: true
              },
              orderBy: { endDate: "desc" },
              take: 1
            }
          }
        },
        posts: {
          select: { id: true, createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 10
        },
        connections: {
          select: { id: true }
        },
        _count: {
          select: {
            connections: true
          }
        }
      }
    });

    // Score and rank leads
    const scoredLeads = await Promise.all(
      users.map(async (user) => {
        const currentExp = user.profile?.experiences?.[0];
        const skillNames = user.profile?.skills?.map((s) => s.name) || [];

        // Calculate recent activity
        const recentPosts = user.posts.filter(
          (p) =>
            new Date(p.createdAt) >
            new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        );
        const daysSinceLastPost = user.posts[0]
          ? Math.floor(
              (Date.now() - new Date(user.posts[0].createdAt).getTime()) /
                (1000 * 60 * 60 * 24)
            )
          : 999;

        // Get mutual connections count (simplified)
        const mutualConnectionsCount = 0; // Would need to query actual mutual connections

        // Prepare scoring factors
        const scoringFactors: LeadScoringFactors = {
          hasPhoto: !!user.image,
          hasHeadline: !!user.profile?.headline,
          hasExperience: !!user.profile?.experiences?.length,
          hasEducation: !!user.profile?.educations?.length,
          hasSkills: skillNames.length > 0,
          recentActivity: daysSinceLastPost,
          postFrequency: recentPosts.length,
          engagementRate: Math.min(100, recentPosts.length * 10),
          connectionCount: user._count.connections,
          mutualConnections: mutualConnectionsCount,
          titleMatch: calculateTitleMatch(
            currentExp?.title || "",
            filters.title ? [filters.title] : filters.keywords.split(" ")
          ),
          industryMatch: calculateIndustryMatch(
            null,
            filters.industry ? [filters.industry] : []
          ),
          seniorityLevel: calculateSeniorityLevel(currentExp?.title || null)
        };

        const leadScore = calculateLeadScore(scoringFactors);

        // Detect buying signals
        const buyingSignals = detectBuyingSignals({
          recentJobChange: currentExp
            ? new Date(currentExp.startDate) >
              new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
            : false,
          recentEngagement: recentPosts.length
        });

        return {
          userId: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          headline: user.profile?.headline,
          location: user.profile?.location,
          currentTitle: currentExp?.title,
          currentCompany: currentExp?.company,
          skills: skillNames.slice(0, 5),
          connections: user._count.connections,
          score: leadScore.total,
          scoreGrade: leadScore.grade,
          priority: leadScore.priority,
          scoreBreakdown: leadScore.breakdown,
          buyingSignals,
          recentActivity: daysSinceLastPost
        };
      })
    );

    // Filter by minimum score and priority
    let filteredLeads = scoredLeads.filter((lead) => {
      if (filters.minScore && lead.score < filters.minScore) return false;
      if (filters.priority && lead.priority !== filters.priority) return false;
      return true;
    });

    filteredLeads = applyIncludeExclude(filteredLeads, filters);

    // Sort leads
    filteredLeads.sort((a, b) => {
      if (sortBy === "score") {
        return sortOrder === "desc" ? b.score - a.score : a.score - b.score;
      }
      if (sortBy === "recent") {
        return sortOrder === "desc"
          ? a.recentActivity - b.recentActivity
          : b.recentActivity - a.recentActivity;
      }
      return 0;
    });

    // Apply limit
    const paginatedLeads = filteredLeads.slice(0, limit);
    const hasMore = filteredLeads.length > limit;

    if (mode === "account") {
      const accountMap = new Map<
        string,
        {
          companyName: string;
          employees: number;
          hot: number;
          leads: typeof paginatedLeads;
          locations: string[];
          titles: string[];
          lastActivity: number;
        }
      >();

      filteredLeads.forEach((lead) => {
        const companyName = (lead.currentCompany || "Unknown Company").trim();
        const existing = accountMap.get(companyName) || {
          companyName,
          employees: 0,
          hot: 0,
          leads: [],
          locations: [],
          titles: [],
          lastActivity: 999,
        };

        existing.employees += 1;
        existing.hot += lead.priority === "hot" ? 1 : 0;
        existing.leads.push(lead);
        if (lead.location) existing.locations.push(lead.location);
        if (lead.currentTitle) existing.titles.push(lead.currentTitle);
        existing.lastActivity = Math.min(existing.lastActivity, lead.recentActivity);

        accountMap.set(companyName, existing);
      });

      const accounts = Array.from(accountMap.values())
        .map((account) => ({
          accountId: `account-${account.companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          companyName: account.companyName,
          employeeCount: account.employees,
          savedLeadCount: account.leads.length,
          hotLeadCount: account.hot,
          topTitles: [...new Set(account.titles)].slice(0, 3),
          topLocations: [...new Set(account.locations)].slice(0, 3),
          signalSummary: [
            {
              type: "high_intent",
              count: account.leads.filter((lead) => lead.buyingSignals.length > 0).length,
              strongCount: account.leads.filter((lead) =>
                lead.buyingSignals.some((signal) => signal.strength === "strong")
              ).length,
            },
          ],
          lastActivityAt:
            account.lastActivity < 999
              ? new Date(Date.now() - account.lastActivity * 24 * 60 * 60 * 1000).toISOString()
              : undefined,
        }))
        .sort((a, b) => b.savedLeadCount - a.savedLeadCount);

      return NextResponse.json({
        mode: "account",
        accounts: accounts.slice(0, limit),
        total: accounts.length,
        hasMore: accounts.length > limit,
        filters,
      });
    }

    return NextResponse.json({
      mode: "lead",
      leads: paginatedLeads,
      total: filteredLeads.length,
      hasMore,
      filters: filters
    });
  } catch (error) {
    console.error("Error searching leads:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

  export async function POST(req: NextRequest) {
    try {
      const body = await req.json().catch(() => ({}));

      const mode = (body?.mode || "lead") as SearchMode;
      const filters = body?.filters || {};
      const baseFilters = filters?.base || {};
      const includeKeywords = Array.isArray(filters?.include)
        ? filters.include
            .flatMap((rule: { values?: string[] }) => rule.values || [])
            .filter(Boolean)
            .join(",")
        : "";
      const excludeKeywords = Array.isArray(filters?.exclude)
        ? filters.exclude
            .flatMap((rule: { values?: string[] }) => rule.values || [])
            .filter(Boolean)
            .join(",")
        : "";

      const url = new URL(req.url);
      Object.entries(baseFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.set(key, String(value));
        }
      });

      if (includeKeywords) url.searchParams.set("includeKeywords", includeKeywords);
      if (excludeKeywords) url.searchParams.set("excludeKeywords", excludeKeywords);
      if (mode) url.searchParams.set("mode", mode);

      if (body?.sort?.by) url.searchParams.set("sortBy", String(body.sort.by));
      if (body?.sort?.order) url.searchParams.set("sortOrder", String(body.sort.order));
      if (body?.pagination?.limit) url.searchParams.set("limit", String(body.pagination.limit));
      if (body?.pagination?.offset) url.searchParams.set("offset", String(body.pagination.offset));

      return GET(new NextRequest(url.toString(), { method: "GET", headers: req.headers }));
    } catch (error) {
      console.error("Error searching leads via POST:", error);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  }
