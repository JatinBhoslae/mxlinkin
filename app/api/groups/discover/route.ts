// Group Discovery/Recommendations
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);

  // Get user's current groups
  const userGroups = await prisma.groupMember.findMany({
    where: { userId: session.user.id },
    select: { groupId: true }
  });

  const userGroupIds = userGroups.map(g => g.groupId);

  // Get user profile for matching
  const userProfile = await prisma.profile.findUnique({
    where: { userId: session.user.id },

    include: {
      skills: true,
      experiences: {
        where: { isCurrent: true },
        take: 1
      }
    }
  });

  const recommendations: Array<{ group: any; score: number; reasons: string[] }> = [];

  // Find groups user isn't in
  const availableGroups = await prisma.group.findMany({
    where: {
      id: { notIn: userGroupIds },
      visibility: 'PUBLIC', // Only recommend public groups
    },
    include: {
      _count: {
        select: {
          members: true
        }
      }
    },

    take: 100
  });

  for (const group of availableGroups) {
    let score = 0;
    const reasons: string[] = [];

    // Match by industry/company
    if (userProfile?.experiences?.[0]?.company) {
      const company = userProfile.experiences[0].company.toLowerCase();
      if (group.description?.toLowerCase().includes(company) || group.name.toLowerCase().includes(company)) {
        score += 10;
        reasons.push('Related to your company');
      }
    }

    // Match by skills
    const userSkills = userProfile?.skills.map(s => s.name.toLowerCase()) || [];
    for (const skill of userSkills) {
      if (group.description?.toLowerCase().includes(skill) || group.name.toLowerCase().includes(skill)) {
        score += 5;
        reasons.push(`Matches your skill: ${skill}`);
        break;
      }
    }

    // Boost by popularity
    if (group._count.members > 1000) {
      score += 3;
      reasons.push('Large active community');
    }

    if (score > 0) {
      recommendations.push({ group, score, reasons });
    }
  }

  // Sort by score
  recommendations.sort((a, b) => b.score - a.score);

  return NextResponse.json({
    recommendations: recommendations.slice(0, limit)
  });
}
