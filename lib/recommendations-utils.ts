/**
 * Professional Recommendations Utilities
 * MXLinkin-style professional recommendations and testimonials
 */

export type RecommendationType = 'COLLEAGUE' | 'MANAGER' | 'CLIENT' | 'VENDOR' | 'MENTEE' | 'MENTOR'
export type RecommendationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'ARCHIVED'
export type RequestStatus = 'PENDING' | 'COMPLETED' | 'DECLINED' | 'EXPIRED'

export interface Recommendation {
  id: string
  recommenderId: string
  recommenderName: string
  recommenderAvatar?: string
  recommenderHeadline?: string
  recommenderTitle?: string
  recommenderCompany?: string
  recommendeeId: string
  recommendeeName: string
  relationship: RecommendationType
  position?: string
  company?: string
  yearsWorkedTogether?: number
  content: string
  highlights: string[]
  skills: string[]
  projectsWorkedOn?: string[]
  status: RecommendationStatus
  isPublic: boolean
  isPinned: boolean
  helpfulCount: number
  createdAt: string
  updatedAt: string
  acceptedAt?: string
}

export interface RecommendationRequest {
  id: string
  requesterId: string
  requesterName: string
  requesterAvatar?: string
  recipientId: string
  recipientName: string
  relationship: RecommendationType
  position?: string
  company?: string
  message?: string
  suggestedHighlights?: string[]
  status: RequestStatus
  createdAt: string
  expiresAt: string
  completedAt?: string
  declinedAt?: string
  declineReason?: string
}

export interface RecommendationTemplate {
  id: string
  name: string
  relationship: RecommendationType
  template: string
  placeholders: string[]
  examples: string[]
}

export interface RecommendationInsight {
  totalReceived: number
  totalGiven: number
  pendingRequests: number
  recentRecommendations: Recommendation[]
  topSkillsMentioned: Array<{ skill: string; count: number }>
  recommendationsByRelationship: Record<RecommendationType, number>
  averageLength: number
  helpfulnessScore: number
}

export interface RecommendationDraft {
  id: string
  requestId: string
  recipientId: string
  recipientName: string
  content: string
  highlights: string[]
  skills: string[]
  lastSaved: string
  autoSaveEnabled: boolean
}

/**
 * Get relationship type display
 */
export function getRelationshipDisplay(type: RecommendationType): {
  label: string
  description: string
  icon: string
} {
  const displays: Record<
    RecommendationType,
    { label: string; description: string; icon: string }
  > = {
    COLLEAGUE: {
      label: 'Colleague',
      description: 'You worked in the same organization',
      icon: '👥',
    },
    MANAGER: {
      label: 'Manager',
      description: 'They managed you directly',
      icon: '👔',
    },
    CLIENT: {
      label: 'Client',
      description: 'You worked with them as a client',
      icon: '🤝',
    },
    VENDOR: {
      label: 'Service Provider',
      description: 'They provided services to you',
      icon: '🛠️',
    },
    MENTEE: {
      label: 'Mentee',
      description: 'You mentored them',
      icon: '🎓',
    },
    MENTOR: {
      label: 'Mentor',
      description: 'They mentored you',
      icon: '🌟',
    },
  }
  return displays[type]
}

/**
 * Validate recommendation content
 */
export function validateRecommendationContent(content: string): {
  valid: boolean
  error?: string
  warnings?: string[]
} {
  const warnings: string[] = []

  if (!content.trim()) {
    return { valid: false, error: 'Recommendation content is required' }
  }

  if (content.length < 50) {
    return {
      valid: false,
      error: 'Recommendation should be at least 50 characters',
    }
  }

  if (content.length > 3000) {
    return {
      valid: false,
      error: 'Recommendation should be less than 3000 characters',
    }
  }

  // Check for quality indicators
  if (content.length < 200) {
    warnings.push('Consider adding more details to make your recommendation stronger')
  }

  if (!content.includes('.')) {
    warnings.push('Use complete sentences for better readability')
  }

  const wordCount = content.split(/\s+/).length
  if (wordCount < 20) {
    warnings.push('More detailed recommendations are more valuable')
  }

  return { valid: true, warnings: warnings.length > 0 ? warnings : undefined }
}

/**
 * Calculate recommendation strength score
 */
export function calculateRecommendationStrength(rec: Recommendation): number {
  let score = 0

  // Length contributes to strength
  const wordCount = rec.content.split(/\s+/).length
  if (wordCount >= 100) score += 30
  else if (wordCount >= 50) score += 20
  else score += 10

  // Specific highlights add value
  score += Math.min(rec.highlights.length * 10, 30)

  // Skills mentioned add value
  score += Math.min(rec.skills.length * 5, 20)

  // Helpfulness from others
  score += Math.min(rec.helpfulCount * 2, 20)

  return Math.min(score, 100)
}

/**
 * Sort recommendations
 */
export function sortRecommendations(
  recommendations: Recommendation[],
  sortBy: 'recent' | 'helpful' | 'pinned' = 'recent'
): Recommendation[] {
  return [...recommendations].sort((a, b) => {
    if (sortBy === 'pinned') {
      if (a.isPinned && !b.isPinned) return -1
      if (!a.isPinned && b.isPinned) return 1
    }

    if (sortBy === 'helpful') {
      return b.helpfulCount - a.helpfulCount
    }

    // Default to recent
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

/**
 * Filter recommendations
 */
export function filterRecommendations(
  recommendations: Recommendation[],
  filters: {
    relationships?: RecommendationType[]
    skills?: string[]
    search?: string
    publicOnly?: boolean
  }
): Recommendation[] {
  return recommendations.filter((rec) => {
    if (filters.relationships && !filters.relationships.includes(rec.relationship)) {
      return false
    }

    if (filters.skills && !filters.skills.some((skill) => rec.skills.includes(skill))) {
      return false
    }

    if (filters.publicOnly && !rec.isPublic) {
      return false
    }

    if (filters.search) {
      const search = filters.search.toLowerCase()
      const matchesContent = rec.content.toLowerCase().includes(search)
      const matchesName = rec.recommenderName.toLowerCase().includes(search)
      const matchesCompany = rec.recommenderCompany?.toLowerCase().includes(search)
      const matchesSkills = rec.skills.some((skill) =>
        skill.toLowerCase().includes(search)
      )

      if (!matchesContent && !matchesName && !matchesCompany && !matchesSkills) {
        return false
      }
    }

    return true
  })
}

/**
 * Group recommendations by relationship
 */
export function groupRecommendationsByRelationship(
  recommendations: Recommendation[]
): Record<RecommendationType, Recommendation[]> {
  const grouped: Record<RecommendationType, Recommendation[]> = {
    COLLEAGUE: [],
    MANAGER: [],
    CLIENT: [],
    VENDOR: [],
    MENTEE: [],
    MENTOR: [],
  }

  recommendations.forEach((rec) => {
    grouped[rec.relationship].push(rec)
  })

  return grouped
}

/**
 * Extract key phrases from recommendation
 */
export function extractKeyPhrases(content: string): string[] {
  const phrases: string[] = []

  // This is a simplified implementation
  // In production, this would use NLP to extract meaningful phrases
  const sentences = content.split(/[.!?]+/).filter((s) => s.trim())

  sentences.forEach((sentence) => {
    const words = sentence.trim().split(/\s+/)
    if (words.length >= 3 && words.length <= 8) {
      phrases.push(sentence.trim())
    }
  })

  return phrases.slice(0, 3)
}

/**
 * Generate recommendation summary
 */
export function generateRecommendationSummary(content: string): string {
  const sentences = content.split(/[.!?]+/).filter((s) => s.trim())
  if (sentences.length === 0) return ''

  // Return first sentence or first 150 characters
  const firstSentence = sentences[0].trim()
  if (firstSentence.length <= 150) return firstSentence + '.'

  return firstSentence.substring(0, 147) + '...'
}

/**
 * Check if recommendation request is expired
 */
export function isRequestExpired(request: RecommendationRequest): boolean {
  const now = new Date()
  const expiryDate = new Date(request.expiresAt)
  return now > expiryDate && request.status === 'PENDING'
}

/**
 * Calculate days until expiry
 */
export function daysUntilExpiry(expiresAt: string): number {
  const now = new Date()
  const expiry = new Date(expiresAt)
  const diffTime = expiry.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return Math.max(0, diffDays)
}

/**
 * Format recommendation date
 */
export function formatRecommendationDate(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`

  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
}

/**
 * Get recommendation quality indicators
 */
export function getRecommendationQuality(rec: Recommendation): {
  score: number
  indicators: Array<{ label: string; met: boolean }>
} {
  const wordCount = rec.content.split(/\s+/).length

  const indicators = [
    {
      label: 'Detailed (100+ words)',
      met: wordCount >= 100,
    },
    {
      label: 'Specific examples',
      met: rec.highlights.length >= 2,
    },
    {
      label: 'Skills mentioned',
      met: rec.skills.length >= 3,
    },
    {
      label: 'Professional relationship',
      met: rec.yearsWorkedTogether !== undefined && rec.yearsWorkedTogether > 0,
    },
  ]

  const metCount = indicators.filter((i) => i.met).length
  const score = Math.round((metCount / indicators.length) * 100)

  return { score, indicators }
}

/**
 * Generate recommendation request message template
 */
export function generateRequestMessage(
  relationship: RecommendationType,
  recipientName: string,
  position?: string
): string {
  const relationshipInfo = getRelationshipDisplay(relationship)

  let message = `Hi ${recipientName},\n\nI hope you're doing well! `

  switch (relationship) {
    case 'COLLEAGUE':
      message += `I really enjoyed working with you${
        position ? ` during our time at ${position}` : ''
      }. `
      break
    case 'MANAGER':
      message += `I learned so much under your leadership${
        position ? ` at ${position}` : ''
      }. `
      break
    case 'CLIENT':
      message += `It was a pleasure working with you on our projects together. `
      break
    case 'MENTOR':
      message += `Your mentorship has been invaluable to my professional growth. `
      break
    default:
      message += `I value our professional relationship. `
  }

  message += `Would you be willing to write me a recommendation on MXLinkin? It would mean a lot to have your perspective on my work.\n\nThank you for considering!`

  return message
}

/**
 * Suggest highlights based on relationship
 */
export function suggestHighlights(relationship: RecommendationType): string[] {
  const suggestions: Record<RecommendationType, string[]> = {
    COLLEAGUE: [
      'Collaboration and teamwork',
      'Communication skills',
      'Problem-solving abilities',
      'Initiative and proactivity',
    ],
    MANAGER: [
      'Leadership qualities',
      'Dependability and reliability',
      'Growth and development',
      'Impact on team/projects',
    ],
    CLIENT: [
      'Quality of deliverables',
      'Professionalism',
      'Meeting deadlines',
      'Understanding business needs',
    ],
    VENDOR: [
      'Service quality',
      'Responsiveness',
      'Value delivered',
      'Partnership approach',
    ],
    MENTEE: [
      'Growth and learning',
      'Applying feedback',
      'Professional development',
      'Future potential',
    ],
    MENTOR: [
      'Guidance and support',
      'Industry expertise',
      'Career advice',
      'Knowledge sharing',
    ],
  }

  return suggestions[relationship] || []
}
