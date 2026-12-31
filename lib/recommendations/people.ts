// People You May Know - Recommendation Engine
import prisma from '@/lib/prisma';

export interface Recommendation {
  userId: string;
  recommendedUserId: string;
  score: number;
  reason: string;
  mutualConnectionCount: number;
}

export async function generatePeopleRecommendations(userId: string): Promise<Recommendation[]> {
  const recommendations: Recommendation[] = [];

  // Get user's current connections
  const connections = await prisma.connection.findMany({
    where: {
      OR: [{ fromUserId: userId }, { toUserId: userId }],
    },
    select: {
      fromUserId: true,
      toUserId: true,
    },
  });

  const connectedUserIds = new Set(
    connections.map((c: typeof connections[0]) => (c.fromUserId === userId ? c.toUserId : c.fromUserId))
  );

  // Get user's profile for company/school matching
  const userProfile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      experiences: true,
      educations: true,
      skills: true,
    },
  });

  if (!userProfile) return recommendations;

  // 1. Mutual connections (2nd degree)
  const mutualConnections = await prisma.$queryRaw<
    { recommendedUserId: string; mutualCount: bigint }[]
  >`
    SELECT c2."connectedUserId" as "recommendedUserId", COUNT(*) as "mutualCount"
    FROM "Connection" c1
    JOIN "Connection" c2 ON (
      c1."connectedUserId" = c2."userId" OR c1."connectedUserId" = c2."connectedUserId"
    )
    WHERE c1."userId" = ${userId}
    AND c2."connectedUserId" != ${userId}
    AND c2."connectedUserId" NOT IN (${Array.from(connectedUserIds).join(',') || "''"})
    GROUP BY c2."connectedUserId"
    HAVING COUNT(*) >= 2
    ORDER BY "mutualCount" DESC
    LIMIT 20
  `;

  for (const rec of mutualConnections) {
    recommendations.push({
      userId,
      recommendedUserId: rec.recommendedUserId,
      score: Number(rec.mutualCount) * 10,
      reason: 'mutual_connections',
      mutualConnectionCount: Number(rec.mutualCount),
    });
  }

  // 2. Same company (current)
  const currentCompanies = userProfile.experiences
    .filter((exp: typeof userProfile.experiences[0]) => exp.isCurrent)
    .map((exp: typeof userProfile.experiences[0]) => exp.company);

  if (currentCompanies.length > 0) {
    const sameCompanyUsers = await prisma.experience.findMany({
      where: {
        company: { in: currentCompanies },
        isCurrent: true,
        profile: {
          userId: {
            notIn: [userId, ...Array.from(connectedUserIds)],
          },
        },
      },
      select: {
        profile: {
          select: { userId: true },
        },
      },
      distinct: ['profileId'],
      take: 10,
    });

    for (const exp of sameCompanyUsers) {
      if (exp.profile?.userId) {
        recommendations.push({
          userId,
          recommendedUserId: exp.profile.userId,
          score: 8,
          reason: 'same_company',
          mutualConnectionCount: 0,
        });
      }
    }
  }

  // 3. Same school
  const schools = userProfile.educations.map((edu: typeof userProfile.educations[0]) => edu.school);
  if (schools.length > 0) {
    const sameSchoolUsers = await prisma.education.findMany({
      where: {
        school: { in: schools },
        profile: {
          userId: {
            notIn: [userId, ...Array.from(connectedUserIds)],
          },
        },
      },
      select: {
        profile: {
          select: { userId: true },
        },
      },
      distinct: ['profileId'],
      take: 10,
    });

    for (const edu of sameSchoolUsers) {
      if (edu.profile?.userId) {
        recommendations.push({
          userId,
          recommendedUserId: edu.profile.userId,
          score: 6,
          reason: 'same_school',
          mutualConnectionCount: 0,
        });
      }
    }
  }

  // 4. Similar skills
  const skillNames = userProfile.skills.map((s: typeof userProfile.skills[0]) => s.name);
  if (skillNames.length >= 3) {
    const similarSkillUsers = await prisma.skill.findMany({
      where: {
        name: { in: skillNames },
        profile: {
          userId: {
            notIn: [userId, ...Array.from(connectedUserIds)],
          },
        },
      },
      select: {
        profile: {
          select: { userId: true },
        },
      },
      take: 50,
    });

    const skillCounts = new Map<string, number>();
    for (const skill of similarSkillUsers) {
      if (skill.profile?.userId) {
        skillCounts.set(skill.profile.userId, (skillCounts.get(skill.profile.userId) || 0) + 1);
      }
    }

    for (const [recommendedUserId, count] of skillCounts.entries()) {
      if (count >= 3) {
        recommendations.push({
          userId,
          recommendedUserId,
          score: count,
          reason: 'similar_skills',
          mutualConnectionCount: 0,
        });
      }
    }
  }

  // Deduplicate and sort by score
  const seenUsers = new Set<string>();
  const uniqueRecs = recommendations.filter((rec) => {
    if (seenUsers.has(rec.recommendedUserId)) return false;
    seenUsers.add(rec.recommendedUserId);
    return true;
  });

  uniqueRecs.sort((a, b) => b.score - a.score);

  return uniqueRecs.slice(0, 50);
}

// In-memory cache: userId → { recommendations, expiresAt }
const _recommendationsCache = new Map<string, { data: Recommendation[]; expiresAt: number }>()
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes

export async function cacheRecommendations(userId: string): Promise<void> {
  const data = await generatePeopleRecommendations(userId)
  _recommendationsCache.set(userId, { data, expiresAt: Date.now() + CACHE_TTL_MS })
}

export function getCachedRecommendations(userId: string): Recommendation[] | null {
  const entry = _recommendationsCache.get(userId)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    _recommendationsCache.delete(userId)
    return null
  }
  return entry.data
}
