/**
 * Jobs System Utilities
 * 
 * Provides helper functions for job-related operations including:
 * - Job filtering and search
 * - Skill matching and recommendations
 * - Application status management
 * - Job analytics and statistics
 */

import type { Job, User, EmploymentType, JobType, ApplicationStatus } from '@prisma/client'

// ============ Types ============

export interface JobFilterOptions {
  searchQuery?: string
  location?: string
  employmentType?: EmploymentType
  jobType?: JobType
  salaryMin?: number
  salaryMax?: number
  skills?: string[]
  datePosted?: 'last7days' | 'last30days' | 'anytime'
  experience?: 'entry' | 'mid' | 'senior' | 'executive'
  remote?: boolean
}

export interface SkillMatch {
  matched: string[]
  missing: string[]
  matchPercentage: number
}

export interface JobRecommendation {
  jobId: string
  score: number
  reasons: string[]
  matchedSkills: string[]
}

export interface ApplicationStats {
  total: number
  applied: number
  reviewed: number
  shortlisted: number
  rejected: number
  accepted: number
  withdrawn: number
}

// ============ Job Matching ============

/**
 * Calculate skill match between user skills and required job skills
 */
export function calculateSkillMatch(
  userSkills: string[],
  requiredSkills: string[]
): SkillMatch {
  const normalizedUserSkills = userSkills.map(s => s.toLowerCase().trim())
  const normalizedRequiredSkills = requiredSkills.map(s => s.toLowerCase().trim())
  
  const matched = normalizedRequiredSkills.filter(skill =>
    normalizedUserSkills.some(userSkill =>
      userSkill === skill || userSkill.includes(skill) || skill.includes(userSkill)
    )
  )
  
  const missing = normalizedRequiredSkills.filter(skill => !matched.includes(skill))
  const matchPercentage = requiredSkills.length > 0 
    ? Math.round((matched.length / requiredSkills.length) * 100)
    : 100
  
  return {
    matched,
    missing,
    matchPercentage,
  }
}

/**
 * Calculate job recommendation score based on multiple factors
 */
export function calculateJobScore(
  job: any,
  userSkills: string[] = [],
  userLocation?: string,
  userExperience?: number,
  appliedJobs?: string[]
): { score: number; reasons: string[] } {
  let score = 0
  const reasons: string[] = []
  const maxScore = 100
  
  // Already applied (negative)
  if (appliedJobs?.includes(job.id)) {
    score -= 25
    reasons.push('Already applied')
  }
  
  // Skill match (up to 35 points)
  if (job.requiredSkills && job.requiredSkills.length > 0 && userSkills.length > 0) {
    const skillMatch = calculateSkillMatch(userSkills, job.requiredSkills)
    score += Math.round((skillMatch.matchPercentage / 100) * 35)
    if (skillMatch.matchPercentage >= 80) {
      reasons.push('Strong skill match')
    } else if (skillMatch.matchPercentage >= 50) {
      reasons.push('Partial skill match')
    }
  }
  
  // Location match (up to 20 points)
  if (userLocation && job.location) {
    const locationMatch = job.location.toLowerCase().includes(userLocation.toLowerCase())
    if (locationMatch) {
      score += 20
      reasons.push('Location match')
    }
  }
  
  if (job.jobType === 'REMOTE') {
    score += 15
    reasons.push('Remote position available')
  }
  
  // Salary range (up to 15 points)
  if (job.salaryMin && job.salaryMax) {
    score += 15
    reasons.push(`$${job.salaryMin.toLocaleString()}-$${job.salaryMax.toLocaleString()} ${job.salaryCurrency || 'USD'}`)
  }
  
  // Freshness bonus (up to 15 points)
  const daysSincePosted = Math.floor(
    (Date.now() - new Date(job.createdAt).getTime()) / (1000 * 60 * 60 * 24)
  )
  if (daysSincePosted <= 7) {
    score += 15
    reasons.push('Recently posted')
  } else if (daysSincePosted <= 30) {
    score += 10
  }
  
  // Ensure score is within bounds
  return {
    score: Math.max(0, Math.min(maxScore, score)),
    reasons: reasons.filter(r => !r.includes('$')), // Remove salary from reasons
  }
}

// ============ Filtering & Search ============

/**
 * Build filter conditions for job search
 */
export function buildJobFilters(options: JobFilterOptions): Record<string, any> {
  const filters: Record<string, any> = {
    status: 'OPEN',
  }
  
  // Search query
  if (options.searchQuery) {
    filters.OR = [
      { title: { contains: options.searchQuery, mode: 'insensitive' } },
      { company: { contains: options.searchQuery, mode: 'insensitive' } },
      { description: { contains: options.searchQuery, mode: 'insensitive' } },
    ]
  }
  
  // Location
  if (options.location) {
    filters.location = { contains: options.location, mode: 'insensitive' }
  }
  
  // Employment type
  if (options.employmentType) {
    filters.employmentType = options.employmentType
  }
  
  // Job type
  if (options.jobType) {
    filters.jobType = options.jobType
  }
  
  // Salary range
  const andConditions = []
  if (options.salaryMin) {
    andConditions.push({ salaryMax: { gte: options.salaryMin } })
  }
  if (options.salaryMax) {
    andConditions.push({ salaryMin: { lte: options.salaryMax } })
  }
  
  if (andConditions.length > 0) {
    filters.AND = andConditions
  }
  
  // Date posted
  if (options.datePosted && options.datePosted !== 'anytime') {
    const daysAgo = options.datePosted === 'last7days' ? 7 : 30
    const date = new Date()
    date.setDate(date.getDate() - daysAgo)
    filters.createdAt = { gte: date }
  }
  
  return filters
}

/**
 * Format job salary range for display
 */
export function formatSalaryRange(
  salaryMin?: number | null,
  salaryMax?: number | null,
  currency: string = 'USD'
): string {
  if (!salaryMin && !salaryMax) {
    return 'Not specified'
  }
  
  const format = (num: number) => `$${Math.round(num / 1000)}k`
  
  if (salaryMin && salaryMax) {
    return `${format(salaryMin)} - ${format(salaryMax)} ${currency}`
  }
  
  if (salaryMin) {
    return `${format(salaryMin)}+ ${currency}`
  }
  
  return `Up to ${format(salaryMax!)} ${currency}`
}

/**
 * Calculate days since job was posted
 */
export function getDaysSincePosted(createdAt: Date | string): number {
  const date = typeof createdAt === 'string' ? new Date(createdAt) : createdAt
  const daysSince = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))
  return daysSince
}

/**
 * Format days since for display
 */
export function formatDaysSince(createdAt: Date | string): string {
  const days = getDaysSincePosted(createdAt)
  
  if (days === 0) {
    return 'Today'
  } else if (days === 1) {
    return 'Yesterday'
  } else if (days < 7) {
    return `${days} days ago`
  } else if (days < 30) {
    const weeks = Math.floor(days / 7)
    return `${weeks} week${weeks > 1 ? 's' : ''} ago`
  } else if (days < 365) {
    const months = Math.floor(days / 30)
    return `${months} month${months > 1 ? 's' : ''} ago`
  }
  
  return 'Long ago'
}

// ============ Application Status ============

/**
 * Get label for application status
 */
export function getApplicationStatusLabel(status: ApplicationStatus): string {
  const labels: Record<ApplicationStatus, string> = {
    DRAFT: 'Draft',
    APPLIED: 'Applied',
    REVIEWED: 'Under Review',
    SHORTLISTED: 'Shortlisted',
    REJECTED: 'Not Selected',
    ACCEPTED: 'Offer Received',
    WITHDRAWN: 'Withdrawn',
  }
  return labels[status] || status
}

/**
 * Get color for application status badge
 */
export function getApplicationStatusColor(status: ApplicationStatus): string {
  const colors: Record<ApplicationStatus, string> = {
    DRAFT: 'gray',
    APPLIED: 'blue',
    REVIEWED: 'purple',
    SHORTLISTED: 'green',
    REJECTED: 'red',
    ACCEPTED: 'emerald',
    WITHDRAWN: 'orange',
  }
  return colors[status] || 'gray'
}

/**
 * Check if application status is terminal
 */
export function isApplicationStatusTerminal(status: ApplicationStatus): boolean {
  return ['REJECTED', 'ACCEPTED', 'WITHDRAWN'].includes(status)
}

// ============ Job Analytics ============

/**
 * Calculate application statistics
 */
export function calculateApplicationStats(applications: any[]): ApplicationStats {
  const stats: ApplicationStats = {
    total: applications.length,
    applied: 0,
    reviewed: 0,
    shortlisted: 0,
    rejected: 0,
    accepted: 0,
    withdrawn: 0,
  }
  
  applications.forEach(app => {
    switch (app.status) {
      case 'APPLIED':
        stats.applied++
        break
      case 'REVIEWED':
        stats.reviewed++
        break
      case 'SHORTLISTED':
        stats.shortlisted++
        break
      case 'REJECTED':
        stats.rejected++
        break
      case 'ACCEPTED':
        stats.accepted++
        break
      case 'WITHDRAWN':
        stats.withdrawn++
        break
    }
  })
  
  return stats
}

/**
 * Calculate job completion percentage
 */
export function calculateJobCompleteness(job: any): number {
  let completeness = 0
  const fields = ['title', 'company', 'description', 'requirements', 'salaryMin']
  
  fields.forEach(field => {
    if (job[field]) {
      completeness += 20
    }
  })
  
  return Math.min(100, completeness)
}

/**
 * Get recommended next action for job application
 */
export function getRecommendedAction(applicationStatus: ApplicationStatus): string {
  const actions: Record<ApplicationStatus, string> = {
    DRAFT: 'Complete and submit your application',
    APPLIED: 'Prepare for interview or check for updates',
    REVIEWED: 'Keep an eye on updates from the recruiter',
    SHORTLISTED: 'Great! Be ready for the next round',
    REJECTED: 'Apply to similar opportunities',
    ACCEPTED: 'Congratulations! Review the offer',
    WITHDRAWN: 'You can reapply after 30 days',
  }
  return actions[applicationStatus] || ''
}

// ============ Validators ============

/**
 * Validate job posting data
 */
export function validateJobData(data: Record<string, any>): { isValid: boolean; errors: string[] } {
  const errors: string[] = []
  
  if (!data.title || data.title.trim().length === 0) {
    errors.push('Job title is required')
  } else if (data.title.length > 100) {
    errors.push('Job title must be less than 100 characters')
  }
  
  if (!data.company || data.company.trim().length === 0) {
    errors.push('Company name is required')
  } else if (data.company.length > 100) {
    errors.push('Company name must be less than 100 characters')
  }
  
  if (!data.employmentType) {
    errors.push('Employment type is required')
  }
  
  if (!data.jobType) {
    errors.push('Job type is required')
  }
  
  if (data.description && data.description.length > 5000) {
    errors.push('Description must be less than 5000 characters')
  }
  
  if (data.salaryMin && data.salaryMax && data.salaryMin > data.salaryMax) {
    errors.push('Minimum salary cannot be greater than maximum salary')
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validate application data
 */
export function validateApplicationData(data: Record<string, any>): { isValid: boolean; errors: string[] } {
  const errors: string[] = []
  
  if (!data.coverLetter || data.coverLetter.trim().length === 0) {
    errors.push('Cover letter is required')
  } else if (data.coverLetter.length > 2000) {
    errors.push('Cover letter must be less than 2000 characters')
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  }
}
