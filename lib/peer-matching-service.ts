// @ts-nocheck
/**
 * Peer Matching Algorithm Service
 * Intelligent algorithm for matching users for study groups, learning partnerships, and collaborative learning
 * Based on course enrollment, skill level, learning goals, availability, and learning style
 */

import { prisma } from '@/lib/db'
import { EventEmitter } from 'events'

export enum StudyGroupType {
  STUDY_GROUP = 'STUDY_GROUP',
  LEARNING_CIRCLE = 'LEARNING_CIRCLE',
  PROJECT_TEAM = 'PROJECT_TEAM',
  MENTORSHIP = 'MENTORSHIP',
  PEER_REVIEW = 'PEER_REVIEW'
}

export enum LearningStyle {
  VISUAL = 'VISUAL',
  AUDITORY = 'AUDITORY',
  READING_WRITING = 'READING_WRITING',
  KINESTHETIC = 'KINESTHETIC',
  MIXED = 'MIXED'
}

export enum SkillLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  EXPERT = 'EXPERT'
}

export interface UserProfile {
  id: string
  name: string
  courses: string[]
  skills: string[]
  skillLevel: SkillLevel
  learningStyle: LearningStyle
  goals: string[]
  timezone: string
  availability: TimeSlot[]
  languages: string[]
  preferredGroupSize: number
  matchScore?: number
  matchReason?: string[]
}

export interface TimeSlot {
  day: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'
  startTime: string // HH:mm format
  endTime: string // HH:mm format
}

export interface PeerMatch {
  userId1: string
  userId2: string
  matchScore: number // 0-100
  compatibilityFactors: CompatibilityFactors
  suggestedGroupType: StudyGroupType
  commonCourses: string[]
  commonGoals: string[]
  matchedAt: Date
}

export interface CompatibilityFactors {
  courseOverlap: number // 0-100
  skillLevelMatch: number // 0-100
  learningStyleCompatibility: number // 0-100
  schedulingCompatibility: number // 0-100
  goalAlignment: number // 0-100
  languageMatch: number // 0-100
  diversityScore: number // 0-100 (how different users are)
}

export interface StudyGroup {
  id: string
  name: string
  description: string
  type: StudyGroupType
  courseId?: string
  members: string[]
  maxMembers: number
  leader: string
  goals: string[]
  createdAt: Date
  schedule?: TimeSlot[]
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED'
}

export interface MatchCriteria {
  userId: string
  courseIds?: string[]
  skillLevel?: SkillLevel
  maxDistance?: number // in match score (0-100)
  preferredGroupType?: StudyGroupType
  minGroupSize?: number
  timeout?: number // in days
}

export interface MatchStats {
  totalMatches: number
  successfulGroups: number
  averageGroupSize: number
  averageMatchScore: number
  groupRetentionRate: number
}

export class PeerMatchingService extends EventEmitter {
  /**
   * Find peer matches for a user
   * Uses multi-factor algorithm combining course overlap, skill level, learning style, and availability
   */
  async findPeerMatches(
    criteria: MatchCriteria,
    limit: number = 10
  ): Promise<PeerMatch[]> {
    try {
      const userProfile = await this.getUserProfile(criteria.userId)

      if (!userProfile) {
        throw new Error('User not found')
      }

      // Get potential matches based on shared courses
      const potentialMatches = await this.getPotentialMatches(
        criteria.userId,
        criteria.courseIds || userProfile.courses,
        limit * 3 // Get more to filter down
      )

      // Score and rank matches
      const scoredMatches = await Promise.all(
        potentialMatches.map(async (match) => {
          const matchProfile = await this.getUserProfile(match.id)
          if (!matchProfile) return null

          const factors = await this.calculateCompatibility(userProfile, matchProfile)
          const score = this.calculateMatchScore(factors)

          return {
            userId1: criteria.userId,
            userId2: match.id,
            matchScore: score,
            compatibilityFactors: factors,
            suggestedGroupType: this.suggestGroupType(factors),
            commonCourses: this.findCommon(userProfile.courses, matchProfile.courses),
            commonGoals: this.findCommon(userProfile.goals, matchProfile.goals),
            matchedAt: new Date()
          } as PeerMatch
        })
      )

      // Filter nulls and sort by score
      const validMatches = scoredMatches
        .filter((m) => m !== null) as PeerMatch[]

      // Apply criteria filters
      const filtered = validMatches.filter((m) => {
        if (criteria.maxDistance && m.matchScore < criteria.maxDistance) {
          return false
        }
        return true
      })

      return filtered.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit)
    } catch (error) {
      console.error('Failed to find peer matches:', error)
      throw error
    }
  }

  /**
   * Create a study group based on matched peers
   */
  async createStudyGroup(
    groupType: StudyGroupType,
    leaderUserId: string,
    memberUserIds: string[],
    groupDetails: {
      name: string
      description: string
      courseId?: string
      goals: string[]
      maxMembers?: number
      schedule?: TimeSlot[]
    }
  ): Promise<StudyGroup> {
    try {
      // Verify leader is in group
      if (!memberUserIds.includes(leaderUserId)) {
        memberUserIds = [leaderUserId, ...memberUserIds]
      }

      // Create group
      const group = await prisma.studyGroup.create({
        data: {
          name: groupDetails.name,
          description: groupDetails.description,
          type: groupType,
          courseId: groupDetails.courseId,
          members: memberUserIds,
          maxMembers: groupDetails.maxMembers || 10,
          leader: leaderUserId,
          goals: groupDetails.goals,
          status: 'ACTIVE'
        }
      })

      // Store schedule if provided — persisted as metadata in goals field
      if (groupDetails.schedule) {
        await prisma.studyGroup.update({
          where: { id: group.id },
          data: {
            goals: JSON.stringify([
              ...(groupDetails.goals ?? []),
              { _schedule: groupDetails.schedule },
            ]),
          },
        })
      }

      this.emit('group:created', {
        groupId: group.id,
        type: groupType,
        memberCount: memberUserIds.length,
        leader: leaderUserId
      })

      return group
    } catch (error) {
      console.error('Failed to create study group:', error)
      throw error
    }
  }

  /**
   * Suggest study group members from existing matches
   */
  async suggestGroupMembers(
    userId: string,
    groupType: StudyGroupType,
    courseId?: string,
    groupSize: number = 4
  ): Promise<UserProfile[]> {
    try {
      const criteria: MatchCriteria = {
        userId,
        courseIds: courseId ? [courseId] : undefined,
        preferredGroupType: groupType,
        minGroupSize: groupSize
      }

      const matches = await this.findPeerMatches(criteria, groupSize - 1)

      if (matches.length === 0) {
        return []
      }

      const suggestedUserIds = matches.map((m) => m.userId2)
      const suggestedProfiles = await Promise.all(
        suggestedUserIds.map((id) => this.getUserProfile(id))
      )

      return suggestedProfiles.filter((p) => p !== null) as UserProfile[]
    } catch (error) {
      console.error('Failed to suggest group members:', error)
      return []
    }
  }

  /**
   * Calculate compatibility between two users
   */
  private async calculateCompatibility(
    user1: UserProfile,
    user2: UserProfile
  ): Promise<CompatibilityFactors> {
    // Course overlap score (0-100)
    const courseOverlap = this.calculateOverlap(user1.courses, user2.courses)

    // Skill level match (100 if same, reduced if different)
    const skillLevelMatch = user1.skillLevel === user2.skillLevel
      ? 100
      : Math.max(0, 100 - Math.abs(this.skillLevelToScore(user1.skillLevel) - this.skillLevelToScore(user2.skillLevel)) * 20)

    // Learning style compatibility
    const learningStyleCompatibility = user1.learningStyle === user2.learningStyle
      ? 100
      : 60 // Different styles can complement each other

    // Scheduling compatibility (check overlapping availability)
    const schedulingCompatibility = this.calculateSchedulingCompatibility(
      user1.availability,
      user2.availability
    )

    // Goal alignment
    const goalAlignment = this.calculateGoalAlignment(user1.goals, user2.goals)

    // Language support
    const languageMatch = this.calculateLanguageMatch(user1.languages, user2.languages)

    // Diversity score (encourages matching users with different backgrounds/perspectives)
    const diversityScore = this.calculateDiversityScore(user1, user2)

    return {
      courseOverlap,
      skillLevelMatch,
      learningStyleCompatibility,
      schedulingCompatibility,
      goalAlignment,
      languageMatch,
      diversityScore
    }
  }

  /**
   * Calculate overall match score from compatibility factors
   * Weighted algorithm balancing complementary factors
   */
  private calculateMatchScore(factors: CompatibilityFactors): number {
    // Weights: What matters most for good matches
    const weights = {
      courseOverlap: 0.25, // Shared courses are crucial
      skillLevelMatch: 0.20, // Similar levels for good collaboration
      learningStyleCompatibility: 0.15, // Learning styles impact group dynamics
      schedulingCompatibility: 0.20, // Must be able to meet
      goalAlignment: 0.10, // Having similar goals helps
      languageMatch: 0.05, // Communication is important
      diversityScore: 0.05 // Some diversity enhances learning
    }

    const score =
      factors.courseOverlap * weights.courseOverlap +
      factors.skillLevelMatch * weights.skillLevelMatch +
      factors.learningStyleCompatibility * weights.learningStyleCompatibility +
      factors.schedulingCompatibility * weights.schedulingCompatibility +
      factors.goalAlignment * weights.goalAlignment +
      factors.languageMatch * weights.languageMatch +
      factors.diversityScore * weights.diversityScore

    return Math.round(score)
  }

  /**
   * Suggest best group type based on compatibility
   */
  private suggestGroupType(factors: CompatibilityFactors): StudyGroupType {
    if (factors.courseOverlap > 80 && factors.skillLevelMatch > 80) {
      return StudyGroupType.STUDY_GROUP
    } else if (factors.skillLevelMatch < 50) {
      return StudyGroupType.MENTORSHIP
    } else if (factors.diversityScore > 70) {
      return StudyGroupType.LEARNING_CIRCLE
    } else if (factors.goalAlignment > 75) {
      return StudyGroupType.PROJECT_TEAM
    }
    return StudyGroupType.STUDY_GROUP
  }

  /**
   * Get user profile with learning preferences
   */
  private async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          enrollments: {
            select: { courseId: true }
          },
          profile: {
            select: {
              timezone: true,
              languages: true,
              learningStyle: true
            }
          }
        }
      })

      if (!user) return null

      // Get skills from profile or infer from courses
      const skills = await this.getUserSkills(userId)

      // Get learning goals
      const goals = await this.getUserGoals(userId)

      // Determine skill level from courses and profile
      const skillLevel = await this.determineSkillLevel(userId, skills)

      const profile: UserProfile = {
        id: user.id,
        name: user.name || 'Unknown',
        courses: user.enrollments.map((e) => e.courseId),
        skills,
        skillLevel,
        learningStyle: (user.profile?.learningStyle as LearningStyle) || LearningStyle.MIXED,
        goals,
        timezone: user.profile?.timezone || 'UTC',
        availability: await this.getUserAvailability(userId),
        languages: user.profile?.languages || ['en'],
        preferredGroupSize: 4
      }

      return profile
    } catch (error) {
      console.error('Failed to get user profile:', error)
      return null
    }
  }

  /**
   * Get potential matches based on shared courses
   */
  private async getPotentialMatches(
    userId: string,
    courseIds: string[],
    limit: number
  ): Promise<any[]> {
    try {
      // Find other users in same courses
      const matches = await prisma.user.findMany({
        where: {
          id: { not: userId },
          enrollments: {
            some: {
              courseId: { in: courseIds }
            }
          }
        },
        select: { id: true },
        take: limit
      })

      return matches
    } catch (error) {
      console.error('Failed to get potential matches:', error)
      return []
    }
  }

  /**
   * Calculate overlap between two arrays (0-100)
   */
  private calculateOverlap(arr1: string[], arr2: string[]): number {
    if (arr1.length === 0 && arr2.length === 0) return 100
    if (arr1.length === 0 || arr2.length === 0) return 0

    const overlap = arr1.filter((item) => arr2.includes(item)).length
    const union = new Set([...arr1, ...arr2]).size

    return Math.round((overlap / union) * 100)
  }

  /**
   * Convert skill level to numeric score
   */
  private skillLevelToScore(level: SkillLevel): number {
    const scores: Record<SkillLevel, number> = {
      [SkillLevel.BEGINNER]: 1,
      [SkillLevel.INTERMEDIATE]: 2,
      [SkillLevel.ADVANCED]: 3,
      [SkillLevel.EXPERT]: 4
    }
    return scores[level]
  }

  /**
   * Calculate scheduling compatibility (0-100)
   */
  private calculateSchedulingCompatibility(
    slots1: TimeSlot[],
    slots2: TimeSlot[]
  ): number {
    if (slots1.length === 0 || slots2.length === 0) return 50 // Neutral

    let overlapHours = 0
    let totalSlots = 0

    for (const slot1 of slots1) {
      for (const slot2 of slots2) {
        if (slot1.day === slot2.day) {
          const start1 = this.timeToMinutes(slot1.startTime)
          const end1 = this.timeToMinutes(slot1.endTime)
          const start2 = this.timeToMinutes(slot2.startTime)
          const end2 = this.timeToMinutes(slot2.endTime)

          const overlapStart = Math.max(start1, start2)
          const overlapEnd = Math.min(end1, end2)

          if (overlapStart < overlapEnd) {
            overlapHours += overlapEnd - overlapStart
          }
        }
      }
    }

    const totalMinutes = slots1.reduce(
      (sum, slot) =>
        sum + (this.timeToMinutes(slot.endTime) - this.timeToMinutes(slot.startTime)),
      0
    )

    return totalMinutes > 0 ? Math.round((overlapHours / totalMinutes) * 100) : 50
  }

  /**
   * Convert time string (HH:mm) to minutes since midnight
   */
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  /**
   * Calculate goal alignment (0-100)
   */
  private calculateGoalAlignment(goals1: string[], goals2: string[]): number {
    return this.calculateOverlap(goals1, goals2)
  }

  /**
   * Calculate language match (0-100)
   */
  private calculateLanguageMatch(langs1: string[], langs2: string[]): number {
    if (langs1.includes('en') && langs2.includes('en')) return 100
    return this.calculateOverlap(langs1, langs2)
  }

  /**
   * Calculate diversity score (0-100)
   * Encourages matching users with different backgrounds
   */
  private calculateDiversityScore(user1: UserProfile, user2: UserProfile): number {
    let diversity = 0

    // Different skill levels can be good (mentorship potential)
    if (user1.skillLevel !== user2.skillLevel) diversity += 30

    // Different learning styles can complement
    if (user1.learningStyle !== user2.learningStyle) diversity += 25

    // Different goals provide diverse perspectives
    const differentGoals = user1.goals.filter((g) => !user2.goals.includes(g)).length
    diversity += Math.min(differentGoals * 10, 25)

    // Different courses provide broader knowledge
    const differentCourses = user1.courses.filter((c) => !user2.courses.includes(c)).length
    diversity += Math.min(differentCourses * 5, 20)

    return Math.min(diversity, 100)
  }

  /**
   * Get user skills (from profile or inferred from courses)
   */
  private async getUserSkills(userId: string): Promise<string[]> {
    try {
      const profile = await prisma.profile.findUnique({
        where: { userId },
        select: { skills: true }
      })

      return profile?.skills || []
    } catch {
      return []
    }
  }

  /**
   * Get user learning goals
   */
  private async getUserGoals(userId: string): Promise<string[]> {
    try {
      const profile = await prisma.profile.findUnique({
        where: { userId },
        select: { goals: true }
      })

      return profile?.goals || []
    } catch {
      return []
    }
  }

  /**
   * Determine skill level based on course progress and endorsements
   */
  private async determineSkillLevel(userId: string, skills: string[]): Promise<SkillLevel> {
    try {
      const enrollments = await prisma.enrollment.count({
        where: { userId }
      })

      if (enrollments === 0) return SkillLevel.BEGINNER
      if (enrollments < 3) return SkillLevel.BEGINNER
      if (enrollments < 8) return SkillLevel.INTERMEDIATE
      if (enrollments < 15) return SkillLevel.ADVANCED
      return SkillLevel.EXPERT
    } catch {
      return SkillLevel.BEGINNER
    }
  }

  /**
   * Get user's available time slots
   */
  private async getUserAvailability(userId: string): Promise<TimeSlot[]> {
    try {
      // Availability is stored in StudyGroup.goals as { _schedule: TimeSlot[] }
      const groups = await prisma.studyGroup.findMany({
        where: { leader: userId, status: 'ACTIVE' },
        select: { goals: true },
        take: 1,
        orderBy: { updatedAt: 'desc' },
      })

      for (const group of groups) {
        const goalsArr = Array.isArray(group.goals) ? group.goals : []
        for (const entry of goalsArr) {
          if (
            entry &&
            typeof entry === 'object' &&
            '_schedule' in entry &&
            Array.isArray((entry as { _schedule: unknown })._schedule)
          ) {
            return (entry as { _schedule: TimeSlot[] })._schedule
          }
        }
      }

      // Fall back to sensible defaults when no stored schedule exists
      return [
        { day: 'MON', startTime: '18:00', endTime: '21:00' },
        { day: 'WED', startTime: '18:00', endTime: '21:00' },
        { day: 'FRI', startTime: '18:00', endTime: '21:00' },
        { day: 'SAT', startTime: '09:00', endTime: '17:00' },
        { day: 'SUN', startTime: '09:00', endTime: '17:00' },
      ]
    } catch {
      return []
    }
  }

  /**
   * Find common elements between two arrays
   */
  private findCommon(arr1: string[], arr2: string[]): string[] {
    return arr1.filter((item) => arr2.includes(item))
  }

  /**
   * Get matching statistics
   */
  async getMatchStatistics(userId: string): Promise<MatchStats> {
    try {
      const [totalGroups, userGroups, allUserGroupsWithMembers] = await Promise.all([
        prisma.studyGroup.count({ where: { status: 'ACTIVE' } }),
        prisma.studyGroup.count({ where: { leader: userId, status: 'ACTIVE' } }),
        prisma.studyGroup.findMany({
          where: { leader: userId },
          select: { members: true },
        }),
      ])

      const memberCounts = allUserGroupsWithMembers.map((g) =>
        Array.isArray(g.members) ? (g.members as unknown[]).length : 0
      )
      const averageGroupSize =
        memberCounts.length > 0
          ? memberCounts.reduce((a, b) => a + b, 0) / memberCounts.length
          : 0

      return {
        totalMatches: totalGroups,
        successfulGroups: userGroups,
        averageGroupSize,
        averageMatchScore: 0,
        groupRetentionRate: userGroups > 0 && totalGroups > 0 ? userGroups / totalGroups : 0,
      }
    } catch (error) {
      console.error('Failed to get match statistics:', error)
      return {
        totalMatches: 0,
        successfulGroups: 0,
        averageGroupSize: 0,
        averageMatchScore: 0,
        groupRetentionRate: 0,
      }
    }
  }
}
