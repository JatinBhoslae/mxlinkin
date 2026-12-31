/**
 * Skills & Endorsements System Utilities
 * Professional skills library, peer endorsements, and skill assessments
 */

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'
export type SkillCategory =
  | 'TECHNICAL'
  | 'SOFT_SKILLS'
  | 'LANGUAGES'
  | 'TOOLS'
  | 'CERTIFICATIONS'
  | 'INDUSTRY_KNOWLEDGE'
export type EndorsementStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'
export type AssessmentStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED'
export type AssessmentDifficulty = 'EASY' | 'MEDIUM' | 'HARD'

export interface Skill {
  id: string
  name: string
  category: SkillCategory
  description?: string
  verified: boolean
  endorsementCount: number
  level?: SkillLevel
  yearsOfExperience?: number
  addedAt: string
  featured: boolean
  assessmentCompleted: boolean
  assessmentScore?: number
  assessmentDate?: string
}

export interface Endorsement {
  id: string
  skillId: string
  skillName: string
  endorserId: string
  endorserName: string
  endorserAvatar?: string
  endorserHeadline?: string
  endorseeId: string
  endorseeName: string
  relationship?: string
  message?: string
  status: EndorsementStatus
  createdAt: string
  acceptedAt?: string
}

export interface SkillAssessment {
  id: string
  skillId: string
  skillName: string
  userId: string
  status: AssessmentStatus
  difficulty: AssessmentDifficulty
  totalQuestions: number
  questionsCompleted: number
  correctAnswers: number
  score: number
  percentile?: number
  passingScore: number
  passed: boolean
  duration: number
  timeLimit: number
  startedAt?: string
  completedAt?: string
  expiresAt?: string
  badge?: string
}

export interface AssessmentQuestion {
  id: string
  assessmentId: string
  question: string
  options: string[]
  correctAnswer: number
  explanation?: string
  difficulty: AssessmentDifficulty
  timeLimit: number
}

export interface SkillRecommendation {
  id: string
  skillId: string
  skillName: string
  category: SkillCategory
  reason: string
  basedOn: 'PROFILE' | 'CONNECTIONS' | 'JOBS' | 'INDUSTRY'
  priority: 'LOW' | 'MEDIUM' | 'HIGH'
  addedBy?: number
}

export interface SkillBadge {
  id: string
  skillId: string
  skillName: string
  badgeName: string
  badgeImage?: string
  earnedAt: string
  expiresAt?: string
  verified: boolean
  shareUrl?: string
}

export interface SkillInsight {
  skillId: string
  skillName: string
  demandTrend: 'RISING' | 'STABLE' | 'DECLINING'
  demandChange: number
  averageSalary?: number
  jobOpenings: number
  topCompanies: string[]
  relatedSkills: string[]
  learningResources: number
}

/**
 * Get skill level display
 */
export function getSkillLevelDisplay(level: SkillLevel): {
  label: string
  color: string
  icon: string
} {
  const displays: Record<
    SkillLevel,
    { label: string; color: string; icon: string }
  > = {
    BEGINNER: {
      label: 'Beginner',
      color: 'text-gray-600 bg-gray-100',
      icon: '⭐',
    },
    INTERMEDIATE: {
      label: 'Intermediate',
      color: 'text-blue-600 bg-blue-100',
      icon: '⭐⭐',
    },
    ADVANCED: {
      label: 'Advanced',
      color: 'text-purple-600 bg-purple-100',
      icon: '⭐⭐⭐',
    },
    EXPERT: {
      label: 'Expert',
      color: 'text-yellow-600 bg-yellow-100',
      icon: '⭐⭐⭐⭐',
    },
  }
  return displays[level]
}

/**
 * Calculate assessment score percentage
 */
export function calculateAssessmentScore(
  correctAnswers: number,
  totalQuestions: number
): number {
  if (totalQuestions === 0) return 0
  return Math.round((correctAnswers / totalQuestions) * 100)
}

/**
 * Sort skills by various criteria
 */
export function sortSkills(
  skills: Skill[],
  sortBy: 'endorsements' | 'alphabetical' | 'recent' | 'featured' = 'endorsements'
): Skill[] {
  return [...skills].sort((a, b) => {
    switch (sortBy) {
      case 'endorsements':
        return b.endorsementCount - a.endorsementCount
      case 'alphabetical':
        return a.name.localeCompare(b.name)
      case 'featured':
        if (a.featured && !b.featured) return -1
        if (!a.featured && b.featured) return 1
        return b.endorsementCount - a.endorsementCount
      case 'recent':
      default:
        return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
    }
  })
}

/**
 * Filter skills
 */
export function filterSkills(
  skills: Skill[],
  filters: {
    categories?: SkillCategory[]
    verified?: boolean
    assessed?: boolean
    minEndorsements?: number
    search?: string
  }
): Skill[] {
  return skills.filter((skill) => {
    if (filters.categories && !filters.categories.includes(skill.category)) {
      return false
    }
    if (filters.verified !== undefined && skill.verified !== filters.verified) {
      return false
    }
    if (filters.assessed !== undefined && skill.assessmentCompleted !== filters.assessed) {
      return false
    }
    if (filters.minEndorsements && skill.endorsementCount < filters.minEndorsements) {
      return false
    }
    if (filters.search) {
      const search = filters.search.toLowerCase()
      const matchesName = skill.name.toLowerCase().includes(search)
      const matchesDescription = skill.description?.toLowerCase().includes(search)
      if (!matchesName && !matchesDescription) {
        return false
      }
    }
    return true
  })
}

/**
 * Get skill category display
 */
export function getCategoryDisplay(category: SkillCategory): string {
  const displays: Record<SkillCategory, string> = {
    TECHNICAL: 'Technical Skills',
    SOFT_SKILLS: 'Soft Skills',
    LANGUAGES: 'Languages',
    TOOLS: 'Tools & Technologies',
    CERTIFICATIONS: 'Certifications',
    INDUSTRY_KNOWLEDGE: 'Industry Knowledge',
  }
  return displays[category]
}

/**
 * Validate skill name
 */
export function validateSkillName(name: string): {
  valid: boolean
  error?: string
} {
  if (!name.trim()) {
    return { valid: false, error: 'Skill name is required' }
  }
  if (name.length < 2) {
    return { valid: false, error: 'Skill name must be at least 2 characters' }
  }
  if (name.length > 50) {
    return { valid: false, error: 'Skill name must be less than 50 characters' }
  }
  return { valid: true }
}

/**
 * Calculate endorsement credibility score
 */
export function calculateEndorsementCredibility(endorsement: Endorsement): number {
  let score = 50 // Base score

  // Relationship adds credibility
  if (endorsement.relationship) {
    const relationshipScores: Record<string, number> = {
      colleague: 30,
      manager: 40,
      direct_report: 25,
      client: 35,
      vendor: 20,
    }
    score += relationshipScores[endorsement.relationship.toLowerCase()] || 0
  }

  // Message adds credibility
  if (endorsement.message && endorsement.message.length > 50) {
    score += 10
  }

  return Math.min(score, 100)
}

/**
 * Get assessment difficulty color
 */
export function getAssessmentDifficultyColor(difficulty: AssessmentDifficulty): string {
  const colors: Record<AssessmentDifficulty, string> = {
    EASY: 'text-green-600 bg-green-100',
    MEDIUM: 'text-yellow-600 bg-yellow-100',
    HARD: 'text-red-600 bg-red-100',
  }
  return colors[difficulty]
}

/**
 * Calculate time remaining for assessment
 */
export function calculateTimeRemaining(
  startedAt: string,
  timeLimit: number
): number {
  const started = new Date(startedAt).getTime()
  const now = Date.now()
  const elapsed = Math.floor((now - started) / 1000)
  return Math.max(0, timeLimit - elapsed)
}

/**
 * Format assessment duration
 */
export function formatAssessmentDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  
  if (minutes === 0) {
    return `${remainingSeconds}s`
  }
  
  return `${minutes}m ${remainingSeconds}s`
}

/**
 * Get skill proficiency from years of experience
 */
export function getSkillProficiency(yearsOfExperience: number): SkillLevel {
  if (yearsOfExperience < 1) return 'BEGINNER'
  if (yearsOfExperience < 3) return 'INTERMEDIATE'
  if (yearsOfExperience < 7) return 'ADVANCED'
  return 'EXPERT'
}

/**
 * Calculate skill strength score
 */
export function calculateSkillStrength(skill: Skill): number {
  let score = 0

  // Endorsements contribute significantly
  score += Math.min(skill.endorsementCount * 5, 40)

  // Verified skills get bonus
  if (skill.verified) score += 20

  // Assessment completion and score
  if (skill.assessmentCompleted) {
    score += 20
    if (skill.assessmentScore) {
      score += (skill.assessmentScore / 100) * 20
    }
  }

  return Math.min(Math.round(score), 100)
}

/**
 * Group skills by category
 */
export function groupSkillsByCategory(skills: Skill[]): Record<SkillCategory, Skill[]> {
  const grouped: Record<SkillCategory, Skill[]> = {
    TECHNICAL: [],
    SOFT_SKILLS: [],
    LANGUAGES: [],
    TOOLS: [],
    CERTIFICATIONS: [],
    INDUSTRY_KNOWLEDGE: [],
  }

  skills.forEach((skill) => {
    grouped[skill.category].push(skill)
  })

  return grouped
}

/**
 * Get top endorsed skills
 */
export function getTopEndorsedSkills(skills: Skill[], limit: number = 5): Skill[] {
  return [...skills]
    .sort((a, b) => b.endorsementCount - a.endorsementCount)
    .slice(0, limit)
}

/**
 * Check if skill assessment is available
 */
export function isAssessmentAvailable(skill: Skill): boolean {
  if (!skill.assessmentCompleted) return true

  if (skill.assessmentDate) {
    const assessmentDate = new Date(skill.assessmentDate)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    return assessmentDate < sixMonthsAgo
  }

  return false
}

/**
 * Get skill demand trend display
 */
export function getDemandTrendDisplay(trend: SkillInsight['demandTrend']): {
  label: string
  color: string
  icon: string
} {
  const displays = {
    RISING: {
      label: 'Rising Demand',
      color: 'text-green-600',
      icon: '📈',
    },
    STABLE: {
      label: 'Stable Demand',
      color: 'text-blue-600',
      icon: '➡️',
    },
    DECLINING: {
      label: 'Declining Demand',
      color: 'text-red-600',
      icon: '📉',
    },
  }
  return displays[trend]
}

/**
 * Format endorsement count
 */
export function formatEndorsementCount(count: number): string {
  if (count === 0) return 'No endorsements yet'
  if (count === 1) return '1 endorsement'
  if (count >= 100) return '99+ endorsements'
  return `${count} endorsements`
}

/**
 * Generate skill recommendations based on profile
 */
export function generateSkillRecommendations(
  existingSkills: Skill[],
  skillDatabase: Skill[]
): SkillRecommendation[] {
  const existingSkillIds = new Set(existingSkills.map((s) => s.id))
  const recommendations: SkillRecommendation[] = []

  // Get skills that are commonly paired with existing skills
  existingSkills.forEach((skill) => {
    // This would typically come from backend analytics
    // For now, we'll return a placeholder structure
  })

  return recommendations
}
