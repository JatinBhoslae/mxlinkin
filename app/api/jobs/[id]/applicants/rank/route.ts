import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApplicationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/api-auth";

/**
 * Calculate applicant match score based on multiple factors
 */
function calculateApplicantScore(application: any, job: any): number {
  let score = 0;
  const maxScore = 100;

  // Experience match (40 points)
  const applicantYears = application.yearsOfExperience || 0;
  if (applicantYears >= 5) {
    score += 40;
  } else if (applicantYears >= 3) {
    score += 30;
  } else if (applicantYears >= 1) {
    score += 20;
  } else {
    score += 10;
  }

  // Education match (20 points)
  const applicantEducation = application.education || "";
  if (applicantEducation.toLowerCase().includes("phd") || applicantEducation.toLowerCase().includes("doctorate")) {
    score += 20;
  } else if (applicantEducation.toLowerCase().includes("master")) {
    score += 18;
  } else if (applicantEducation.toLowerCase().includes("bachelor")) {
    score += 15;
  } else if (applicantEducation) {
    score += 10;
  }

  // Skills match (30 points)
  const requiredSkills = job.requiredSkills || [];
  const applicantSkills = application.skills || [];
  if (requiredSkills.length > 0) {
    const matchedSkills = applicantSkills.filter((skill: string) =>
      requiredSkills.some((req: string) => req.toLowerCase() === skill.toLowerCase())
    );
    const skillMatchPercent = matchedSkills.length / requiredSkills.length;
    score += skillMatchPercent * 30;
  } else {
    // If no required skills specified, give partial credit for having skills
    score += applicantSkills.length > 0 ? 15 : 0;
  }

  return Math.min(Math.round(score), maxScore);
}

/**
 * POST /api/jobs/[jobId]/applicants/rank
 * Rank all applicants for a job using AI scoring
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { id: jobId } = await params;

  // Verify user owns this job
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      title: true,
      requiredSkills: true,
      posterId: true
    }
  });

  if (!job) {
    return NextResponse.json(
        { error: "Job not found" },
        { status: 404 });
  }

  if (job.posterId !== session.user.id) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  // Get all applications for this job
  const applications = await prisma.jobApplication.findMany({
    where: { jobId },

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
                orderBy: { startDate: "desc" },
                take: 3,
                select: {
                  company: true,
                  startDate: true,
                  endDate: true
                }
              },
              educations: {
                orderBy: { startDate: "desc" },
                take: 2,
                select: {
                  school: true,
                  fieldOfStudy: true,
                  degree: true
                }
              },
              skills: {
                select: {
                  name: true,
                  endorsements: {
                    select: { id: true }
                  }
                }
              }
            }
          }
        }
      }
    }
  });

  // Calculate scores for each applicant
  const rankedApplicants = applications.map((application) => {
    const yearsOfExperience = (application.user.profile?.experiences || []).reduce((total, exp) => {
      const start = new Date(exp.startDate);
      const end = exp.endDate ? new Date(exp.endDate) : new Date();
      const years = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365);
      return total + years;
    }, 0);

    const education = (application.user.profile?.educations || [])[0]?.degree || "";
    const skills = (application.user.profile?.skills || []).map((s) => s.name);

    const score = calculateApplicantScore(
      {
        ...application,
        yearsOfExperience: Math.round(yearsOfExperience),
        education,
        skills
      },
      job
    );

    return {
      applicationId: application.id,
      applicant: {
        id: application.user.id,
        name: application.user.name,
        email: application.user.email,
        image: application.user.image,
        headline: application.user.profile?.headline || "",
        location: application.user.profile?.location || "",
        yearsOfExperience: Math.round(yearsOfExperience),
        education: application.user.profile?.educations || [],
        topSkills: (application.user.profile?.skills || []).slice(0, 5),
        recentExperience: application.user.profile?.experiences || []
      },
      status: application.status,
      appliedAt: application.appliedAt,
      score,
      scoreBreakdown: {
        experienceScore: Math.min(40, Math.round((yearsOfExperience / 5) * 40)),
        educationScore: education.toLowerCase().includes("master") ? 18 : education.toLowerCase().includes("bachelor") ? 15 : 10,
        skillsScore: Math.round((skills.filter(s => job.requiredSkills?.includes(s)).length / Math.max(1, job.requiredSkills?.length || 1)) * 30),
        applicationQualityScore: 0
      }
    };
  });

  // Sort by score descending
  rankedApplicants.sort((a, b) => b.score - a.score);

  return NextResponse.json({
    jobId,
    jobTitle: job.title,
    totalApplicants: rankedApplicants.length,
    rankedApplicants,
    rankedAt: new Date()
  });
}

/**
 * GET /api/jobs/[jobId]/applicants/rank
 * Get previously ranked applicants
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
  }

  const { id: jobId } = await params;
  const { searchParams } = new URL(req.url);
  const minScore = searchParams.get("minScore");
  const status = searchParams.get("status");

  const statusFilter = status ? ApplicationStatus[status as keyof typeof ApplicationStatus] : undefined;
  if (status && !statusFilter) {
    return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 });
  }

  // Verify user owns this job
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      posterId: true
    }
  });

  if (!job) {
    return NextResponse.json(
        { error: "Job not found" },
        { status: 404 });
  }

  if (job.posterId !== session.user.id) {
    return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 });
  }

  // Get applications with filters
  const applications = await prisma.jobApplication.findMany({
    where: {
      jobId,
      ...(statusFilter && { status: statusFilter })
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
              headline: true
            }
          }
        }
      }
    },

    orderBy: { appliedAt: "desc" }
  });

  // Note: In a production system, you'd want to store the scores in the database
  // For now, we return the applications without scores for GET requests
  // Use POST to calculate fresh rankings

  return NextResponse.json({
    applications,
    message: "Use POST to calculate fresh rankings with AI scoring"
  });
}
