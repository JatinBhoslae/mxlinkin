import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

type DemoCount = { name: string; count: number }

function topN(map: Map<string, number>, n = 5): DemoCount[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, count]) => ({ name, count }))
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  // Get followers with their profile data
  const followers = await prisma.follow.findMany({
    where: { followeeId: userId },
    select: {
      createdAt: true,
      follower: {
        select: {
          profile: {
            select: {
              location: true,
              industry: true,
              company: true,
              headline: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const totalFollowers = followers.length;

  // Compute weekly growth
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const newFollowersThisWeek = followers.filter((f) => f.createdAt >= oneWeekAgo).length;

  // Aggregate demographics
  const locationMap = new Map<string, number>();
  const industryMap = new Map<string, number>();
  const companyMap = new Map<string, number>();

  for (const f of followers) {
    const p = f.follower.profile;
    if (!p) continue;
    if (p.location) locationMap.set(p.location, (locationMap.get(p.location) ?? 0) + 1);
    if (p.industry) industryMap.set(p.industry, (industryMap.get(p.industry) ?? 0) + 1);
    if (p.company) companyMap.set(p.company, (companyMap.get(p.company) ?? 0) + 1);
  }

  // Growth over time (monthly buckets, last 12 months)
  const monthBuckets = new Map<string, number>();
  for (const f of followers) {
    const key = f.createdAt.toISOString().slice(0, 7); // "YYYY-MM"
    monthBuckets.set(key, (monthBuckets.get(key) ?? 0) + 1);
  }
  const growthOverTime = [...monthBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([month, count]) => ({ month, count }));

  return NextResponse.json({
    topLocations: topN(locationMap),
    topIndustries: topN(industryMap),
    topJobFunctions: [],
    topCompanies: topN(companyMap),
    growthOverTime,
    totalFollowers,
    newFollowersThisWeek,
  });
}

