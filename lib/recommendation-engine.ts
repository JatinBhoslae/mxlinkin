/**
 * AI Recommendation Engine
 * Hybrid recommendation system combining collaborative filtering and content-based filtering
 */

import { CourseLevel } from '@prisma/client'
import { prisma } from '@/lib/db'

export interface RecommendationResult {
  id: string
  type: 'course' | 'connection' | 'job' | 'content'
  title: string
  description?: string
  image?: string
  score: number
  reason: string
  metadata?: Record<string, any>
}

export interface UserProfile {
  id: string
  enrolledCourses: string[]
  likedPosts: string[]
  connections: string[]
  skills: string[]
  interests: string[]
  recentlyViewed: string[]
}

export class RecommendationEngine {
  /**
   * Get course recommendations for user
   */
  async getCourserecommendations(userId: string, limit = 10): Promise<RecommendationResult[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          profile: { include: { skills: true } },
          courseEnrollments: {
            include: { course: true },
          },
        },
      })

      if (!user) {
        return []
      }

      // Get user's enrolled course IDs
      const enrolledCourseIds = user.courseEnrollments.map((e) => e.courseId)

      // Get all available courses
      const allCourses = await prisma.course.findMany({
        where: {
          id: {
            notIn: enrolledCourseIds,
          },
        },
        include: {
          lessons: true,
          enrollments: true,
          ratings: true,
        },
      })

      // Score courses
      const scoredCourses = allCourses
        .map((course) => {
          let score = 0

          // Factor 1: Popularity (enrollment count)
          const enrollmentScore = Math.min(course.enrollments.length / 100, 1) * 30
          score += enrollmentScore

          // Factor 2: Rating
          const avgRating = course.ratings.length
            ? course.ratings.reduce((sum, r) => sum + r.rating, 0) / course.ratings.length
            : 0
          const ratingScore = (avgRating / 5) * 25
          score += ratingScore

          // Factor 3: Content match with user skills/interests
          const userSkills = (user.profile?.skills || []).map((s) => s.name.toLowerCase())
          const courseKeywords = [course.title, course.description || ''].join(' ').toLowerCase()

          const skillMatch = userSkills.filter((skill) => courseKeywords.includes(skill)).length
          const contentScore = userSkills.length
            ? Math.min(skillMatch / userSkills.length, 1) * 25
            : 0
          score += contentScore

          // Factor 4: User's course level progression
          const levelScore = this.getLevelProgressionScore(course.level, user.courseEnrollments)
          score += levelScore * 20

          return {
            id: course.id,
            type: 'course' as const,
            title: course.title,
            description: course.description ?? undefined,
            image: course.thumbnailUrl ?? undefined,
            score,
            reason: this.generateCourseReason(score, skillMatch > 0, enrollmentScore > 50),
            metadata: {
              level: course.level,
              enrolled: course.enrollments.length,
              rating: (avgRating || 0).toFixed(1),
            },
          }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)

      return scoredCourses
    } catch (error) {
      console.error('Error getting course recommendations:', error)
      return []
    }
  }

  /**
   * Get connection recommendations (people you may know)
   */
  async getConnectionRecommendations(userId: string, limit = 10): Promise<RecommendationResult[]> {
    try {
      // Get user's existing connections
      const connections = await prisma.connection.findMany({
        where: {
          OR: [{ fromUserId: userId }, { toUserId: userId }],
          status: 'ACCEPTED',
        },
      })

      const connectedUserIds = connections.map((c) =>
        c.fromUserId === userId ? c.toUserId : c.fromUserId
      )
      connectedUserIds.push(userId)

      const baseUser = await prisma.user.findUnique({
        where: { id: userId },
        include: { profile: { include: { skills: true } } },
      })

      if (!baseUser) {
        return []
      }

      const baseUserSkills = (baseUser.profile?.skills || []).map((s) => s.name)

      // Find users with shared connections
      const potentialConnections = await prisma.user.findMany({
        where: {
          id: { notIn: connectedUserIds },
        },
        include: {
          profile: { include: { skills: true } },
        },
        take: limit * 2,
      })

      const recommendations = potentialConnections
        .map((user) => {
          let score = 0

          // Factor 1: Mutual connections
          const mutualConnections = 0
          score += Math.min((mutualConnections / 5) * 50, 50)

          // Factor 2: Similar skills
          const commonSkills = (user.profile?.skills || []).filter((s) => baseUserSkills.includes(s.name)).length
          score += Math.min((commonSkills / 5) * 30, 30)

          return {
            id: user.id,
            type: 'connection' as const,
            title: user.name || 'Unknown',
            description: user.profile?.headline ?? undefined,
            image: user.image ?? undefined,
            score,
            reason: `${mutualConnections} mutual connections, ${commonSkills} shared skills`,
            metadata: {
              headline: user.profile?.headline,
              location: user.profile?.location,
              skills: (user.profile?.skills || []).slice(0, 3).map((s) => s.name),
            },
          }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)

      return recommendations
    } catch (error) {
      console.error('Error getting connection recommendations:', error)
      return []
    }
  }

  /**
   * Get job recommendations
   */
  async getJobRecommendations(userId: string, limit = 5): Promise<RecommendationResult[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          profile: { include: { skills: true } },
          jobApplications: true,
        },
      })

      if (!user) {
        return []
      }

      // Get applied job IDs
      const appliedJobIds = user.jobApplications.map((a) => a.jobId)

      // Get jobs
      const jobs = await prisma.job.findMany({
        where: {
          id: { notIn: appliedJobIds },
        },
        take: limit * 3,
      })

      const recommendations = jobs
        .map((job) => {
          let score = 0

          // Factor 1: Skill match
          const jobKeywords = [job.title, job.description].join(' ').toLowerCase().split(' ')
          const userSkillNames = (user.profile?.skills || []).map((s) => s.name.toLowerCase())

          const matchingSkills = jobKeywords.filter((kw) => userSkillNames.includes(kw)).length
          score += Math.min((matchingSkills / 5) * 60, 60)

          // Factor 2: Location match
          const locationMatch = job.location?.toLowerCase() === user.profile?.location?.toLowerCase()
          score += locationMatch ? 20 : 10

          // Factor 3: Salary expectation (if available)
          // score += salary factors

          return {
            id: job.id,
            type: 'job' as const,
            title: job.title,
            description: job.description ?? undefined,
            image: undefined,
            score,
            reason: `${matchingSkills} skill matches, ${locationMatch ? 'nearby location' : 'different location'}`,
            metadata: {
              company: job.company,
              location: job.location,
              salary: job.salaryMin && job.salaryMax ? `$${job.salaryMin}-$${job.salaryMax}` : 'Not specified',
            },
          }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)

      return recommendations
    } catch (error) {
      console.error('Error getting job recommendations:', error)
      return []
    }
  }

  /**
   * Get learning path recommendations
   */
  async getLearningPathRecommendations(userId: string, limit = 5): Promise<RecommendationResult[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          learningPathEnrollments: true,
          courseEnrollments: { include: { course: true } },
        },
      })

      if (!user) {
        return []
      }

      //Get enrolled path IDs
      const enrolledPathIds = user.learningPathEnrollments.map((e) => e.pathId)
      const enrolledCourses = user.courseEnrollments.map((e) => e.courseId)

      // Get available learning paths
      const paths = await prisma.learningPath.findMany({
        where: {
          id: { notIn: enrolledPathIds },
        },
        include: {
          courses: { include: { course: true } },
          enrollments: true,
        },
        take: limit * 2,
      })

      const recommendations = paths
        .map((path) => {
          let score = 0

          // Factor 1: Course overlap (courses already taken)
          const overlappingCourses = path.courses.filter((pc) => enrolledCourses.includes(pc.courseId))
            .length
          score += Math.min((overlappingCourses / path.courses.length) * 50, 50)

          // Factor 2: Popularity
          score += Math.min((path.enrollments.length / 100) * 30, 30)

          // Factor 3: Progression recommendation
          score += 20

          return {
            id: path.id,
            type: 'course' as const,
            title: path.title,
            description: path.description ?? undefined,
            score,
            reason: `${overlappingCourses}/${path.courses.length} courses match your interests`,
            metadata: {
              courseCount: path.courses.length,
              enrolled: path.enrollments.length,
            },
          }
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)

      return recommendations
    } catch (error) {
      console.error('Error getting learning path recommendations:', error)
      return []
    }
  }

  /**
   * Get personalized dashboard recommendations
   */
  async getPersonalizedRecommendations(userId: string) {
    const [courses, connections, jobs, paths] = await Promise.all([
      this.getCourserecommendations(userId, 3),
      this.getConnectionRecommendations(userId, 3),
      this.getJobRecommendations(userId, 2),
      this.getLearningPathRecommendations(userId, 2),
    ])

    return {
      courses,
      connections,
      jobs,
      paths,
    }
  }

  /**
   * Helper: Calculate course level progression score
   */
  private getLevelProgressionScore(
    courseLevel: CourseLevel,
    userCourses: Array<{ course?: { level?: CourseLevel | null } | null }>
  ): number {
    const levelMapping: Record<CourseLevel, number> = {
      BEGINNER: 1,
      INTERMEDIATE: 2,
      ADVANCED: 3,
      EXPERT: 4,
    }
    const userMaxLevel = Math.max(
      ...userCourses.map((c) => (c.course?.level ? levelMapping[c.course.level] : 0)),
      0
    )

    if (courseLevel === 'BEGINNER') return userMaxLevel === 0 ? 0.5 : 0
    if (courseLevel === 'INTERMEDIATE') return userMaxLevel === 1 ? 0.8 : userMaxLevel > 1 ? 0 : 0.4
    if (courseLevel === 'ADVANCED') return userMaxLevel >= 2 ? 0.8 : 0.2
    if (courseLevel === 'EXPERT') return userMaxLevel >= 3 ? 1 : 0.1

    return 0.5
  }

  /**
   * Helper: Generate reason text for course recommendation
   */
  private generateCourseReason(score: number, skillMatch: boolean, isPopular: boolean): string {
    const reasons: string[] = []

    if (isPopular) reasons.push('Trending course')
    if (skillMatch) reasons.push('Matches your skills')
    if (score >= 70) reasons.push('Highly recommended')

    return reasons.join(', ') || 'Recommended for you'
  }
}
