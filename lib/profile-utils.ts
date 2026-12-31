/**
 * Profile System Utilities
 * 
 * Provides helper functions for profile-related operations including:
 * - Profile completion calculation
 * - Skill endorsement management
 * - Recommendation handling
 * - Profile visibility and privacy
 * - Profile view tracking
 */

import type { Profile, User, ProfileLanguage } from '@prisma/client'

// ============ Types ============

export interface ProfileCompleteness {
  percentage: number
  completedSections: string[]
  missingSections: string[]
  score: number
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
}

export interface ProfileSection {
  id: string
  name: string
  weight: number
  isOptional: boolean
  description: string
}

export interface SkillEndorsement {
  skillId: string
  skillName: string
  endorsementCount: number
  endorsedBy: string[] // User IDs
  recentlyEndorsedBy?: string[]
  percentageMatch?: number
}

export interface RecommendationData {
  id: string
  giverName: string
  giverTitle?: string
  giverImage?: string
  relationship: string
  content: string
  createdAt: Date
  isPublic: boolean
  upvotes: number
}

export interface ProfileStats {
  viewCount: number
  connectionCount: number
  recommendationCount: number
  endorsementCount: number
  followerCount: number
}

export interface ProfileBadge {
  id: string
  name: string
  description: string
  icon: string
  earnedAt?: Date
  progress?: number // 0-100 for badges in progress
}

export interface ProfileVisibility {
  isPublic: boolean
  showEmail: boolean
  showPhoneNumber: boolean
  showEducation: boolean
  showExperience: boolean
  showSkills: boolean
  allowMessages: boolean
  allowRecommendations: boolean
}

// ============ Profile Completeness ============

const PROFILE_SECTIONS: Record<string, ProfileSection> = {
  headline: {
    id: 'headline',
    name: 'Professional Headline',
    weight: 10,
    isOptional: false,
    description: 'Your professional title or headline',
  },
  about: {
    id: 'about',
    name: 'About Section',
    weight: 15,
    isOptional: false,
    description: 'Tell your professional story',
  },
  photo: {
    id: 'photo',
    name: 'Profile Photo',
    weight: 10,
    isOptional: false,
    description: 'Professional profile picture',
  },
  experience: {
    id: 'experience',
    name: 'Work Experience',
    weight: 20,
    isOptional: false,
    description: 'Your employment history',
  },
  education: {
    id: 'education',
    name: 'Education',
    weight: 15,
    isOptional: false,
    description: 'Your educational background',
  },
  skills: {
    id: 'skills',
    name: 'Skills',
    weight: 15,
    isOptional: false,
    description: 'Your professional skills',
  },
  certifications: {
    id: 'certifications',
    name: 'Certifications',
    weight: 5,
    isOptional: true,
    description: 'Professional certifications and credentials',
  },
  publications: {
    id: 'publications',
    name: 'Publications',
    weight: 5,
    isOptional: true,
    description: 'Articles and publications you\'ve written',
  },
  projects: {
    id: 'projects',
    name: 'Projects',
    weight: 5,
    isOptional: true,
    description: 'Notable projects you\'ve completed',
  },
}

/**
 * Calculate profile completeness percentage
 */
export function calculateProfileCompleteness(profile: any): ProfileCompleteness {
  const completedSections: string[] = []
  const missingSections: string[] = []
  let totalWeight = 0
  let completedWeight = 0

  // Check each section
  if (profile.headline) {
    completedSections.push('headline')
  } else {
    missingSections.push('headline')
  }

  if (profile.about && profile.about.length > 50) {
    completedSections.push('about')
  } else {
    missingSections.push('about')
  }

  if (profile.photoUrl || profile.user?.image) {
    completedSections.push('photo')
  } else {
    missingSections.push('photo')
  }

  if (profile.experiences && profile.experiences.length > 0) {
    completedSections.push('experience')
  } else {
    missingSections.push('experience')
  }

  if (profile.educations && profile.educations.length > 0) {
    completedSections.push('education')
  } else {
    missingSections.push('education')
  }

  if (profile.skills && profile.skills.length > 3) {
    completedSections.push('skills')
  } else {
    missingSections.push('skills')
  }

  if (profile.certifications && profile.certifications.length > 0) {
    completedSections.push('certifications')
  }

  if (profile.publications && profile.publications.length > 0) {
    completedSections.push('publications')
  }

  if (profile.projects && profile.projects.length > 0) {
    completedSections.push('projects')
  }

  // Calculate weighted score
  Object.values(PROFILE_SECTIONS).forEach(section => {
    totalWeight += section.weight
    if (completedSections.includes(section.id)) {
      completedWeight += section.weight
    }
  })

  const percentage = Math.round((completedWeight / totalWeight) * 100)

  // Determine level
  let level: 'beginner' | 'intermediate' | 'advanced' | 'expert' = 'beginner'
  if (percentage >= 80) level = 'expert'
  else if (percentage >= 60) level = 'advanced'
  else if (percentage >= 40) level = 'intermediate'

  return {
    percentage,
    completedSections,
    missingSections,
    score: completedWeight,
    level,
  }
}

/**
 * Get next action to improve profile
 */
export function getNextProfileAction(completeness: ProfileCompleteness): string {
  if (completeness.missingSections.length === 0) {
    return 'Your profile is complete! Keep it updated with your latest experience.'
  }

  // Prioritize by weight
  const prioritized = completeness.missingSections
    .map(sectionId => PROFILE_SECTIONS[sectionId])
    .filter(s => s !== undefined)
    .sort((a, b) => b.weight - a.weight)

  const nextSection = prioritized[0]
  return `Add ${nextSection?.name || 'missing information'} to improve your profile.`
}

/**
 * Get profile completeness badge
 */
export function getCompletenessLevel(percentage: number): {
  level: string
  color: string
  icon: string
  description: string
} {
  if (percentage >= 100) {
    return {
      level: 'Complete',
      color: 'emerald',
      icon: '✓',
      description: 'Profile is complete',
    }
  } else if (percentage >= 80) {
    return {
      level: 'Expert',
      color: 'blue',
      icon: '★',
      description: 'Highly complete profile',
    }
  } else if (percentage >= 60) {
    return {
      level: 'Advanced',
      color: 'indigo',
      icon: '◆',
      description: 'Well-rounded profile',
    }
  } else if (percentage >= 40) {
    return {
      level: 'Intermediate',
      color: 'amber',
      icon: '◇',
      description: 'Good start',
    }
  }
  return {
    level: 'Beginner',
    color: 'gray',
    icon: '○',
    description: 'Just getting started',
  }
}

// ============ Skill Endorsements ============

/**
 * Format skill endorsements for display
 */
export function formatSkillEndorsements(skills: any[]): SkillEndorsement[] {
  return skills.map(skill => ({
    skillId: skill.id,
    skillName: skill.name,
    endorsementCount: skill.endorsements?.length || 0,
    endorsedBy: skill.endorsements?.map((e: any) => e.endorserId) || [],
    recentlyEndorsedBy: skill.endorsements
      ?.slice(0, 3)
      .map((e: any) => e.endorser?.name || 'Unknown') || [],
  }))
}

/**
 * Get top skills by endorsement count
 */
export function getTopSkills(skills: any[], limit: number = 5): SkillEndorsement[] {
  return formatSkillEndorsements(skills)
    .sort((a, b) => b.endorsementCount - a.endorsementCount)
    .slice(0, limit)
}

/**
 * Calculate skill relevance score for job
 */
export function calculateSkillRelevance(
  userSkills: string[],
  jobRequiredSkills: string[]
): number {
  if (jobRequiredSkills.length === 0) return 100

  const normalizedUserSkills = userSkills.map(s => s.toLowerCase().trim())
  const matches = jobRequiredSkills.filter(required =>
    normalizedUserSkills.some(userSkill =>
      userSkill === required.toLowerCase() ||
      userSkill.includes(required.toLowerCase())
    )
  )

  return Math.round((matches.length / jobRequiredSkills.length) * 100)
}

// ============ Recommendations ============

/**
 * Format recommendations for display
 */
export function formatRecommendations(recommendations: any[]): RecommendationData[] {
  return recommendations.map(rec => ({
    id: rec.id,
    giverName: rec.giver?.name || 'Unknown',
    giverTitle: rec.giver?.profile?.headline,
    giverImage: rec.giver?.image,
    relationship: rec.relationship || 'Professional',
    content: rec.content,
    createdAt: rec.createdAt,
    isPublic: rec.isPublic !== false,
    upvotes: rec.upvotes || 0,
  }))
}

/**
 * Get recommendation statistics
 */
export function getRecommendationStats(recommendations: any[]): {
  total: number
  avgLength: number
  publicCount: number
  recentCount: number
} {
  const recent30Days = new Date()
  recent30Days.setDate(recent30Days.getDate() - 30)

  return {
    total: recommendations.length,
    avgLength:
      recommendations.length > 0
        ? Math.round(
            recommendations.reduce((sum, r) => sum + (r.content?.length || 0), 0) /
              recommendations.length
          )
        : 0,
    publicCount: recommendations.filter(r => r.isPublic !== false).length,
    recentCount: recommendations.filter((r) => new Date(r.createdAt) >= recent30Days).length,
  }
}

// ============ Profile Visibility & Privacy ============

/**
 * Get default visibility settings
 */
export function getDefaultVisibility(): ProfileVisibility {
  return {
    isPublic: true,
    showEmail: false,
    showPhoneNumber: false,
    showEducation: true,
    showExperience: true,
    showSkills: true,
    allowMessages: true,
    allowRecommendations: true,
  }
}

/**
 * Check if profile is visible to user
 */
export function isProfileVisibleTo(
  profile: any,
  viewerUserId?: string,
  profileUserId?: string
): boolean {
  // Own profile always visible
  if (viewerUserId === profileUserId) return true

  // Check public setting
  if (!profile.isPublic) {
    // Only visible to connections
    return profile.isConnection || false
  }

  // Public profile visible to everyone
  return true
}

/**
 * Get visible profile sections
 */
export function getVisibleSections(
  profile: any,
  settings: ProfileVisibility
): Record<string, boolean> {
  return {
    headline: true, // Always visible
    about: true, // Always visible
    photo: true, // Always visible
    experience: settings.showExperience,
    education: settings.showEducation,
    skills: settings.showSkills,
    contact: settings.showEmail || settings.showPhoneNumber,
    recommendations: true,
    endorsements: settings.showSkills,
  }
}

// ============ Profile View Tracking ============

/**
 * Track profile view
 */
export async function trackProfileView(
  profileOwnerId: string,
  viewerId?: string,
  viewerName?: string
): Promise<void> {
  // Would be called from API route
  if (!viewerId) {
    // Anonymous view
    console.log(`Anonymous view of profile ${profileOwnerId}`)
  }
}

/**
 * Format profile view count
 */
export function formatViewCount(count: number): string {
  if (count === 0) return 'No views yet'
  if (count === 1) return '1 view'
  if (count < 1000) return `${count} views`
  if (count < 1000000) return `${(count / 1000).toFixed(1)}K views`
  return `${(count / 1000000).toFixed(1)}M views`
}

// ============ Profile Badges ============

/**
 * Calculate profile badges
 */
export function calculateProfileBadges(profile: any): ProfileBadge[] {
  const badges: ProfileBadge[] = []

  // Complete profile badge
  if (profile.completeness?.percentage >= 100) {
    badges.push({
      id: 'complete-profile',
      name: 'Complete Profile',
      description: 'You have a complete MXLinkin profile',
      icon: '✓',
      earnedAt: profile.updatedAt,
    })
  }

  // Verified badge
  if (profile.user?.emailVerified) {
    badges.push({
      id: 'verified-email',
      name: 'Email Verified',
      description: 'Your email address has been verified',
      icon: '✓',
      earnedAt: profile.user.emailVerified,
    })
  }

  // Top skills badge
  if (profile.skills?.length >= 5) {
    badges.push({
      id: 'top-skills',
      name: 'Top Skills Listed',
      description: 'You have listed 5 or more skills',
      icon: '★',
      earnedAt: profile.createdAt,
    })
  }

  // Experienced badge
  if (profile.experiences?.length >= 3) {
    badges.push({
      id: 'experienced',
      name: 'Experienced Professional',
      description: 'You have 3+ years of experience',
      icon: '◆',
      earnedAt: profile.createdAt,
    })
  }

  // Endorsed badge
  const totalEndorsements = profile.skills?.reduce(
    (sum: number, skill: any) => sum + (skill.endorsements?.length || 0),
    0
  ) || 0
  if (totalEndorsements >= 10) {
    badges.push({
      id: 'well-endorsed',
      name: 'Well Endorsed',
      description: 'You have 10+ skill endorsements',
      icon: '★',
      earnedAt: profile.updatedAt,
    })
  }

  // Recommended badge
  if (profile.recommendationsReceived?.length >= 3) {
    badges.push({
      id: 'well-recommended',
      name: 'Highly Recommended',
      description: 'You have 3+ professional recommendations',
      icon: '♥',
      earnedAt: profile.updatedAt,
    })
  }

  return badges
}

// ============ Validators ============

/**
 * Validate profile data
 */
export function validateProfileData(data: Record<string, any>): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (data.headline && data.headline.length > 120) {
    errors.push('Headline must be less than 120 characters')
  }

  if (data.about && data.about.length > 2600) {
    errors.push('About section must be less than 2600 characters')
  }

  if (data.customUrl && !/^[a-zA-Z0-9-]+$/.test(data.customUrl)) {
    errors.push('Custom URL can only contain letters, numbers, and hyphens')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validate experience data
 */
export function validateExperienceData(data: Record<string, any>): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!data.title || data.title.trim().length === 0) {
    errors.push('Job title is required')
  }

  if (!data.company || data.company.trim().length === 0) {
    errors.push('Company name is required')
  }

  if (!data.startDate) {
    errors.push('Start date is required')
  }

  if (data.endDate && data.startDate && new Date(data.endDate) < new Date(data.startDate)) {
    errors.push('End date cannot be before start date')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}
