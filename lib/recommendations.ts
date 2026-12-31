import OpenAI from 'openai'
import { prisma } from './db'

/**
 * AI Recommendations Engine using OpenAI
 * Generates personalized recommendations for jobs, connections, content, and learning
 */

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null

export interface JobRecommendation {
  jobId: string
  title: string
  company: string
  matchScore: number
  reason: string
  skills: string[]
}

export interface ConnectionRecommendation {
  userId: string
  name: string
  headline: string
  location: string
  mutualConnections: number
  reason: string
  matchScore: number
}

export interface ContentRecommendation {
  postId: string
  author: string
  content: string
  relevance: number
  reason: string
}

export interface CourseRecommendation {
  courseId: string
  title: string
  instructor: string
  level: string
  matchScore: number
  reason: string
}

/**
 * Generate job recommendations for a user
 */
export async function generateJobRecommendations(
  userId: string,
  limit: number = 5
): Promise<JobRecommendation[]> {
  try {
    if (!openai) {
      return getJobRecommendationsBasedOnHeuristics(userId, limit)
    }

    // Get user profile and applied jobs
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        jobApplications: { include: { job: true } },
        savedJobs: true,
      },
    })

    if (!user) return []

    // Get available jobs
    const availableJobs = await prisma.job.findMany({
      where: {
        NOT: {
          OR: [
            { applications: { some: { userId } } },
            { savedJobs: { some: { userId } } },
          ],
        },
      },
      take: 20,
    })

    if (availableJobs.length === 0) return []

    // Build user profile for AI analysis
    const userContext = `
User Profile:
- Name: ${user.name}
- Headline: ${user.profile?.headline || 'Not specified'}
- Location: ${user.profile?.location || 'Not specified'}
- About: ${user.profile?.about || 'Not specified'}
- Previously Applied: ${user.jobApplications.map(a => a.job.title).join(', ') || 'None'}
`

    const jobsContext = availableJobs.map(job => `
Job: ${job.title}
Company: ${job.company}
Description: ${job.description ? job.description.substring(0, 200) : 'No description'}...
Required Skills: ${job.requiredSkills?.join(', ') || 'Not specified'}
Employment Type: ${job.employmentType}
Job Type: ${job.jobType}
`).join('\n')

    const prompt = `
${userContext}

Available Jobs:
${jobsContext}

Based on the user's profile, skills, and experience, recommend the top ${limit} most suitable jobs from the list above.

For each recommendation, provide:
1. Job ID/Title
2. Matching percentage (0-100)
3. Specific reason why this job is a good match

Format response as JSON array with fields: jobId, title, company, matchScore, reason, skills
`

    const response = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000,
    })

    const content = response.choices[0]?.message?.content || '[]'
    const recommendations = JSON.parse(content)

    // Map back to actual jobs and return
    return recommendations.map((rec: any) => {
      const job = availableJobs.find(j => j.title.toLowerCase().includes(rec.title.toLowerCase()))
      return {
        jobId: job?.id || '',
        title: rec.title,
        company: rec.company,
        matchScore: rec.matchScore,
        reason: rec.reason,
        skills: rec.skills,
      }
    }).filter((rec: any) => rec.jobId)
  } catch (error) {
    console.error('Job recommendations failed:', error)
    return getJobRecommendationsBasedOnHeuristics(userId, limit)
  }
}

/**
 * Heuristic-based job recommendations (fallback)
 */
async function getJobRecommendationsBasedOnHeuristics(
  userId: string,
  limit: number
): Promise<JobRecommendation[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      jobApplications: true,
    },
  })

  if (!user?.profile) return []

  const jobs = await prisma.job.findMany({
    where: {
      NOT: {
        applications: { some: { userId } },
      },
    },
    take: limit,
    orderBy: { createdAt: 'desc' },
  })

  return jobs.map(job => ({
    jobId: job.id,
    title: job.title,
    company: job.company,
    matchScore: calculateJobMatchScore(user, job),
    reason: `Match based on your profile and experience`,
    skills: job.requiredSkills || [],
  }))
}

function calculateJobMatchScore(user: any, job: any): number {
  let score = 0

  // Skill match (40%)
  if (user.profile?.skills && job.requiredSkills) {
    const matchedSkills = user.profile.skills.filter((s: string) =>
      job.requiredSkills?.includes(s)
    ).length
    score += (matchedSkills / job.requiredSkills.length) * 40
  }

  // Job type preference (20%)
  score += 20

  // Recency (20%)
  const daysOld = (Date.now() - new Date(job.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  if (daysOld < 1) score += 20
  else if (daysOld < 7) score += 15
  else if (daysOld < 30) score += 10

  // Popularity based on applications (20%)
  score += Math.min(20, 5)

  return Math.min(100, Math.round(score))
}

/**
 * Generate connection recommendations
 */
export async function generateConnectionRecommendations(
  userId: string,
  limit: number = 10
): Promise<ConnectionRecommendation[]> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        following: true,
        followers: true,
      },
    })

    if (!user) return []

    // Find users with similar location who aren't already connected
    const similarUsers = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: userId } },
          { status: 'ACTIVE' },
        ],
      },
      include: {
        profile: true,
        followers: { where: { followerId: userId } },
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
          },
        },
      },
      take: limit,
    })

    return similarUsers.map(candidate => ({
      userId: candidate.id,
      name: candidate.name || 'Unknown',
      headline: candidate.profile?.headline || '',
      location: candidate.profile?.location || '',
      mutualConnections: candidate.followers.length,
      reason: generateConnectionReason(user, candidate),
      matchScore: calculateConnectionScore(user, candidate),
    }))
  } catch (error) {
    console.error('Connection recommendations failed:', error)
    return []
  }
}

function generateConnectionReason(user: any, candidate: any): string {
  const reasons: string[] = []

  if (candidate.profile?.location === user.profile?.location) {
    reasons.push('same location')
  }

  return reasons.length > 0
    ? `You both are in ${reasons.join(' and ')}`
    : 'Recommended based on profile'
}

function calculateConnectionScore(user: any, candidate: any): number {
  let score = 0

  // Location match
  if (user.profile?.location === candidate.profile?.location) {
    score += 40
  }

  // Active user bonus
  score += Math.min(40, (candidate._count?.posts || 0) / 2)

  // Follower quality
  if (candidate._count?.followers ?? 0 > 100) {
    score += 20
  }

  return Math.min(100, Math.round(score))
}

/**
 * Generate content recommendations
 */
export async function generateContentRecommendations(
  userId: string,
  limit: number = 10
): Promise<ContentRecommendation[]> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    })

    if (!user) return []

    // Get posts from followed users or with recent engagement
    const relevantPosts = await prisma.post.findMany({
      where: {
        author: { followers: { some: { followerId: userId } } },
        NOT: {
          OR: [
            { authorId: userId },
            { reactions: { some: { userId } } },
          ],
        },
      },
      include: {
        author: true,
        _count: { select: { reactions: true, comments: true } },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    })

    return relevantPosts.map(post => ({
      postId: post.id,
      author: post.author.name || 'Unknown',
      content: post.content.substring(0, 100) + '...',
      relevance: calculateContentRelevance(user, post),
      reason: 'Based on your network activity',
    }))
  } catch (error) {
    console.error('Content recommendations failed:', error)
    return []
  }
}

function calculateContentRelevance(user: any, post: any): number {
  let score = 0

  // Engagement score
  const engagementScore = (post._count?.reactions || 0) + (post._count?.comments || 0) * 2
  score += Math.min(30, engagementScore / 5)

  // Recency
  const daysOld = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  if (daysOld < 1) score += 30
  else if (daysOld < 7) score += 20
  else if (daysOld < 30) score += 10

  // Author network (bonus for followed authors)
  score += 30

  return Math.min(100, Math.round(score))
}

/**
 * Save recommendation to database (optional - can be implemented with a new table)
 * Currently just logs the recommendation
 */
export async function saveRecommendation(
  userId: string,
  type: 'JOB' | 'CONNECTION' | 'CONTENT' | 'COURSE',
  targetId: string,
  score: number
): Promise<void> {
  try {
    const existing = await prisma.aiRecommendation.findFirst({
      where: { userId, recommendationType: type, targetId },
    })
    if (existing) {
      await prisma.aiRecommendation.update({
        where: { id: existing.id },
        data: { score, isViewed: false, isDismissed: false },
      })
    } else {
      await prisma.aiRecommendation.create({
        data: {
          userId,
          recommendationType: type,
          targetId,
          targetType: type,
          score,
        },
      })
    }
  } catch (error) {
    console.error('Failed to save recommendation:', error)
  }
}

/**
 * Get saved recommendations for user (placeholder)
 */
export async function getRecommendations(
  userId: string,
  type?: 'JOB' | 'CONNECTION' | 'CONTENT' | 'COURSE',
  limit: number = 20
) {
  try {
    return await prisma.aiRecommendation.findMany({
      where: {
        userId,
        ...(type ? { recommendationType: type } : {}),
        isDismissed: false,
      },
      orderBy: { score: 'desc' },
      take: limit,
    })
  } catch (error) {
    console.error('Failed to fetch recommendations:', error)
    return []
  }
}

/**
 * Generate and save all recommendations for a user
 */
export async function generateAllRecommendations(userId: string): Promise<void> {
  try {
    console.log(`🤖 Generating recommendations for user ${userId}...`)

    const [jobRecs, connectionRecs, contentRecs] = await Promise.all([
      generateJobRecommendations(userId, 10),
      generateConnectionRecommendations(userId, 15),
      generateContentRecommendations(userId, 20),
    ])

    // Save job recommendations
    for (const rec of jobRecs) {
      await saveRecommendation(userId, 'JOB', rec.jobId, rec.matchScore)
    }

    // Save connection recommendations
    for (const rec of connectionRecs) {
      await saveRecommendation(userId, 'CONNECTION', rec.userId, rec.matchScore)
    }

    // Save content recommendations
    for (const rec of contentRecs) {
      await saveRecommendation(userId, 'CONTENT', rec.postId, rec.relevance)
    }

    console.log(`✅ Generated ${jobRecs.length + connectionRecs.length + contentRecs.length} recommendations`)
  } catch (error) {
    console.error('Failed to generate all recommendations:', error)
  }
}
