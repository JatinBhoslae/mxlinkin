// Job Recommendations Algorithm
import prisma from '@/lib/prisma';

export interface JobRecommendation {
  job: any;
  score: number;
  reasons: string[];
}

export async function generateJobRecommendations(userId: string): Promise<JobRecommendation[]> {
  const recommendations: JobRecommendation[] = [];

  // Get user profile
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        include: {
          experiences: true,
          educations: true,
          skills: true,
        },
      },
      jobApplications: {
        select: { jobId: true },
      },
      savedJobs: {
        select: { jobId: true },
      },
    },
  });

  if (!user?.profile) return recommendations;

  const appliedJobIds = user.jobApplications.map(a => a.jobId);
  const savedJobIds = user.savedJobs.map(s => s.jobId);
  const excludedJobIds = [...appliedJobIds, ...savedJobIds];

  // 1. Match by skills
  const userSkills = user.profile.skills.map(s => s.name.toLowerCase());
  
  if (userSkills.length > 0) {
    const skillMatchJobs = await prisma.companyJob.findMany({
      where: {
        id: { notIn: excludedJobIds },
        OR: userSkills.map(skill => ({
          description: { contains: skill, mode: 'insensitive' },
        })),
      },
      include: {
        company: true,
      },
      take: 50,
    });

    for (const job of skillMatchJobs) {
      const matchingSkills = userSkills.filter(skill =>
        job.description?.toLowerCase().includes(skill)
      );
      
      if (matchingSkills.length > 0) {
        recommendations.push({
          job,
          score: matchingSkills.length * 10,
          reasons: [`Matches ${matchingSkills.length} of your skills`],
        });
      }
    }
  }

  // 2. Match by experience level
  const totalExperience = calculateTotalExperience(user.profile.experiences);
  const experienceLevel = getExperienceLevel(totalExperience);

  const levelMatchJobs = await prisma.companyJob.findMany({
    where: {
      id: { notIn: excludedJobIds },
    },
    include: {
      company: true,
    },
    take: 20,
  });

  for (const job of levelMatchJobs) {
    const existing = recommendations.find(r => r.job.id === job.id);
    if (existing) {
      existing.score += 8;
      existing.reasons.push('Matches your experience level');
    } else {
      recommendations.push({
        job,
        score: 8,
        reasons: ['Matches your experience level'],
      });
    }
  }

  // 3. Match by current company industry
  const currentExperience = user.profile.experiences.find(e => e.isCurrent);
  if (currentExperience) {
    const sameIndustryJobs = await prisma.companyJob.findMany({
      where: {
        id: { notIn: excludedJobIds },
        description: { contains: currentExperience.company, mode: 'insensitive' },
      },
      include: {
        company: true,
      },
      take: 10,
    });

    for (const job of sameIndustryJobs) {
      const existing = recommendations.find(r => r.job.id === job.id);
      if (existing) {
        existing.score += 6;
        existing.reasons.push('Similar to your current role');
      } else {
        recommendations.push({
          job,
          score: 6,
          reasons: ['Similar to your current role'],
        });
      }
    }
  }

  // 4. Match by location preference
  if (user.profile.location) {
    const locationJobs = await prisma.companyJob.findMany({
      where: {
        id: { notIn: excludedJobIds },
        location: { contains: user.profile.location, mode: 'insensitive' },
      },
      include: {
        company: true,
      },
      take: 20,
    });

    for (const job of locationJobs) {
      const existing = recommendations.find(r => r.job.id === job.id);
      if (existing) {
        existing.score += 5;
        existing.reasons.push('Located in your area');
      } else {
        recommendations.push({
          job,
          score: 5,
          reasons: ['Located in your area'],
        });
      }
    }
  }

  // Deduplicate and sort by score
  const uniqueRecs = Array.from(
    new Map(recommendations.map(r => [r.job.id, r])).values()
  );

  uniqueRecs.sort((a, b) => b.score - a.score);

  return uniqueRecs.slice(0, 50);
}

function calculateTotalExperience(experiences: any[]): number {
  let totalMonths = 0;

  for (const exp of experiences) {
    if (!exp.startDate) continue;

    const start = new Date(exp.startDate);
    const end = exp.isCurrent ? new Date() : exp.endDate ? new Date(exp.endDate) : new Date();

    const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    totalMonths += months;
  }

  return Math.round(totalMonths / 12); // years
}

function getExperienceLevel(years: number): string {
  if (years === 0) return 'entry';
  if (years <= 2) return 'junior';
  if (years <= 5) return 'mid';
  if (years <= 10) return 'senior';
  return 'executive';
}
