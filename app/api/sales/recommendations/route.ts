import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import {
  calculateLeadScore,
  calculateSeniorityLevel,
  detectBuyingSignals,
  type LeadScoringFactors
} from "@/lib/leadScoring";

// GET /api/sales/recommendations - Get AI-powered lead recommendations
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const url = new URL(req.url);
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "10"), 50);
    const type = url.searchParams.get("type") || "all"; // all, hot, growth, new_market

    // Check if user has Sales Navigator access
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        premiumTier: true,
        premiumExpiresAt: true,
        profile: {
          select: {
            headline: true
          }
        }
      }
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

    // Get user's saved leads to analyze patterns
    const savedLeads = await prisma.lead.findMany({
      where: { savedById: session.user.id },
      select: {
        userId: true,
        user: {
          select: {
            profile: {
              select: {
                headline: true
              }
            }
          }
        },
        score: true,
        status: true,
        activities: {
          select: { activityType: true }
        }
      },
      take: 100
    });

    // Analyze patterns in saved leads
    const industryPatterns = new Map<string, number>();
    const titleKeywords = new Map<string, number>();
    let convertedCount = 0;

    savedLeads.forEach((lead) => {
      // Track industry preferences (higher weight for converted leads)
      // Note: industry field not available in profile, using headline parsing instead
      
      // Track title keywords (higher weight for converted leads)
      const headline = lead.user.profile?.headline;
      if (headline) {
        const keywords = headline.split(" ").slice(0, 3);
        const weight = lead.status === "converted" ? 2 : 1;
        keywords.forEach((kw) => {
          const lower = kw.toLowerCase();
          titleKeywords.set(
            lower,
            (titleKeywords.get(lower) || 0) + weight
          );
        });
      }

      if (lead.status === "converted") convertedCount++;
    });

    // Sort patterns by frequency
    const topIndustries = Array.from(industryPatterns.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((e) => e[0]);

    const topKeywords = Array.from(titleKeywords.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map((e) => e[0]);

    // Fetch candidate users (not yet saved)
    const candidates = await prisma.user.findMany({
      where: {
        NOT: {
          savedLeads: {
            some: { savedById: session.user.id }
          }
        },
        profile: {
          isNot: null
        }
      },

      take: limit * 3,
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
          select: { connections: true }
        }
      }
    });

    // Score and rank recommendations
    const recommendations = candidates
      .map((candidate) => {
        // Calculate recommendation score based on patterns
        let matchScore = 0;

        // Title keyword match (weight: 40%) - prioritize title since industry field not available
        if (candidate.profile?.headline) {
          const headlineWords = candidate.profile.headline
            .toLowerCase()
            .split(" ");
          const keywordMatches = topKeywords.filter((kw) =>
            headlineWords.some((hw) => hw.includes(kw))
          ).length;
          matchScore += keywordMatches * 5;
          // Bonus for having skills in top keywords
          if (
            candidate.profile.skills &&
            candidate.profile.skills.some((s) =>
              topKeywords.includes(s.name.toLowerCase())
            )
          ) {
            matchScore += 10;
          }
        }

        // Recent activity (weight: 25%)
        const recentPosts = candidate.posts.filter(
          (p) =>
            new Date(p.createdAt) >
            new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        );
        if (recentPosts.length > 0) {
          matchScore += 20;
        } else if (candidate.posts.length > 0) {
          matchScore += 10;
        }

        // Network size (weight: 15%)
        if (candidate._count.connections > 500) {
          matchScore += 15;
        } else if (candidate._count.connections > 100) {
          matchScore += 10;
        }

        // Profile completeness (weight: 10%)
        let profileScore = 0;
        if (candidate.image) profileScore += 2;
        if (candidate.profile?.headline) profileScore += 2;
        if (candidate.profile?.location) profileScore += 2;
        if (candidate.profile?.bio) profileScore += 2;
        if (candidate.profile?.skills && candidate.profile.skills.length > 0)
          profileScore += 2;
        matchScore += profileScore;

        // Calculate actual lead score
        const currentExp = candidate.profile?.experiences?.[0];
        const daysSinceLastPost = candidate.posts[0]
          ? Math.floor(
              (Date.now() - new Date(candidate.posts[0].createdAt).getTime()) /
                (1000 * 60 * 60 * 24)
            )
          : 999;

        const scoringFactors: LeadScoringFactors = {
          hasPhoto: !!candidate.image,
          hasHeadline: !!candidate.profile?.headline,
          hasExperience: !!candidate.profile?.experiences?.length,
          hasEducation: !!candidate.profile?.educations?.length,
          hasSkills: !!candidate.profile?.skills?.length,
          recentActivity: daysSinceLastPost,
          postFrequency: recentPosts.length,
          engagementRate: Math.min(100, recentPosts.length * 10),
          connectionCount: candidate._count.connections,
          mutualConnections: 0,
          titleMatch: matchScore > 50 ? 1 : 0,
          industryMatch: topKeywords.some((kw) =>
            candidate.profile?.headline?.toLowerCase().includes(kw)
          )
            ? 1
            : 0,
          seniorityLevel: calculateSeniorityLevel(currentExp?.title || null)
        };

        const leadScore = calculateLeadScore(scoringFactors);
        const buyingSignals = detectBuyingSignals({
          recentJobChange: currentExp
            ? new Date(currentExp.startDate) >
              new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
            : false,
          recentEngagement: recentPosts.length
        });

        return {
          userId: candidate.id,
          name: candidate.name,
          image: candidate.image,
          headline: candidate.profile?.headline,
          location: candidate.profile?.location,
          currentTitle: currentExp?.title,
          currentCompany: currentExp?.company,
          industry: null, // industry field not in profile
          connections: candidate._count.connections,
          recentActivity: daysSinceLastPost,
          leadScore: leadScore.total,
          scoreGrade: leadScore.grade,
          priority: leadScore.priority,
          leadScoreBreakdown: leadScore.breakdown,
          matchScore, // Pattern match score (0-100)
          recommendationReason: getRecommendationReason(
            matchScore,
            topIndustries,
            topKeywords,
            null,
            candidate.profile?.headline,
            buyingSignals.length
          ),
          buyingSignals,
          skills: candidate.profile?.skills?.map((s) => s.name).slice(0, 5)
        };
      })
      .filter((rec) => {
        // Filter by type
        if (type === "hot") return rec.leadScore >= 80;
        if (type === "growth") return rec.matchScore >= 40;
        if (type === "new_market") return rec.matchScore < 30;
        return true;
      })
      .sort((a, b) => {
        // Primary sort by match score + lead score combined
        const aScore = a.matchScore * 0.6 + a.leadScore * 0.4;
        const bScore = b.matchScore * 0.6 + b.leadScore * 0.4;
        return bScore - aScore;
      })
      .slice(0, limit);

    return NextResponse.json({
      recommendations,
      count: recommendations.length,
      insights: {
        topIndustries,
        topKeywords,
        totalSavedLeads: savedLeads.length,
        conversionRate:
          savedLeads.length > 0
            ? Math.round((convertedCount / savedLeads.length) * 100)
            : 0
      }
    });
  } catch (error) {
    console.error("Error generating recommendations:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}

function getRecommendationReason(
  matchScore: number,
  topIndustries: string[],
  topKeywords: string[],
  industry: string | null | undefined,
  headline: string | null | undefined,
  buyingSignalsCount: number
): string {
  const reasons = [];

  // Skills/Title match
  if (headline && topKeywords.length > 0) {
    const matches = topKeywords.filter((kw) =>
      headline.toLowerCase().includes(kw)
    );
    if (matches.length > 0) {
      reasons.push(`Role match: ${matches.join(", ")}`);
    }
  }

  // Buying signals
  if (buyingSignalsCount > 0) {
    reasons.push(`${buyingSignalsCount} buying signal(s)`);
  }

  // Pattern strength
  if (matchScore >= 70) {
    reasons.push("Strong pattern match");
  } else if (matchScore >= 40) {
    reasons.push("Good pattern match");
  }

  return reasons.length > 0 ? reasons.join(" • ") : "Potential match";
}
