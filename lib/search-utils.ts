/**
 * Search & Discovery System Utilities
 * Handles profile search, talent search, and recommendations
 */

export interface SearchResult {
  id: string
  type: 'profile' | 'post' | 'company' | 'job'
  title: string
  subtitle?: string
  description?: string
  image?: string
  relevanceScore: number
  matchedFields: string[]
}

export interface TalentProfile {
  userId: string
  name: string
  headline: string
  location?: string
  skills: string[]
  experience: number // years
  image?: string
  rating?: number
  availability?: 'available' | 'open' | 'not-interested'
  salary?: {
    min: number
    max: number
    currency: string
  }
}

export interface SearchFilters {
  query?: string
  type?: 'all' | 'profile' | 'post' | 'company' | 'job'
  location?: string
  skills?: string[]
  experience?: { min: number; max: number }
  availability?: 'available' | 'open' | 'not-interested'
  sortBy?: 'relevance' | 'recent' | 'rating' | 'connections'
  limit?: number
  offset?: number
}

export interface DiscoveryContent {
  id: string
  type: 'trend' | 'person' | 'company' | 'article'
  title: string
  description?: string
  image?: string
  popularityScore: number
  views: number
  shares: number
  timestamp: string
}

export interface SearchSuggestion {
  text: string
  type: 'recent' | 'trending' | 'saved'
  icon?: string
}

// Search

/**
 * Validate search query
 */
export function validateSearchQuery(query: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!query || query.trim().length === 0) {
    errors.push('Search query cannot be empty')
  }

  if (query.length > 200) {
    errors.push('Search query must be 200 characters or less')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Tokenize search query (split into keywords)
 */
export function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(token => token.length > 0)
}

/**
 * Calculate search relevance score
 */
export function calculateSearchRelevance(
  query: string,
  targetText: string,
  isExactMatch: boolean = false
): number {
  const queryTokens = tokenizeQuery(query)
  const targetLower = targetText.toLowerCase()

  let score = 0

  if (isExactMatch && targetLower === query.toLowerCase()) {
    return 1.0
  }

  queryTokens.forEach(token => {
    if (targetLower.includes(token)) {
      score += 0.1
    }
  })

  return Math.min(score, 1.0)
}

/**
 * Filter search results by relevance
 */
export function filterAndSortResults(
  results: SearchResult[],
  minRelevance: number = 0.3
): SearchResult[] {
  return results
    .filter(r => r.relevanceScore >= minRelevance)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
}

/**
 * Apply search filters
 */
export function applySearchFilters(
  results: SearchResult[],
  filters: SearchFilters
): SearchResult[] {
  let filtered = [...results]

  if (filters.type && filters.type !== 'all') {
    filtered = filtered.filter(r => r.type === filters.type)
  }

  // Apply limit
  if (filters.limit) {
    filtered = filtered.slice(filters.offset || 0, (filters.offset || 0) + filters.limit)
  }

  return filtered
}

// Talent Search

/**
 * Calculate talent match score
 */
export function calculateTalentMatchScore(
  candidate: TalentProfile,
  requiredSkills: string[],
  requiredExperience: number
): number {
  let score = 0

  // Skill match (60%)
  const matchedSkills = candidate.skills.filter(s =>
    requiredSkills.some(rs => rs.toLowerCase() === s.toLowerCase())
  )
  const skillScore = (matchedSkills.length / requiredSkills.length) * 0.6
  score += skillScore

  // Experience match (40%)
  const experienceScore = Math.min(candidate.experience / requiredExperience, 1) * 0.4
  score += experienceScore

  return Math.min(score, 1.0)
}

/**
 * Filter talent by criteria
 */
export function filterTalent(
  candidates: TalentProfile[],
  filters: {
    requiredSkills?: string[]
    experience?: { min: number; max: number }
    location?: string
    availability?: string
    minScore?: number
  }
): TalentProfile[] {
  let filtered = [...candidates]

  if (filters.requiredSkills && filters.requiredSkills.length > 0) {
    filtered = filtered.filter(c =>
      filters.requiredSkills!.some(skill =>
        c.skills.some(s => s.toLowerCase() === skill.toLowerCase())
      )
    )
  }

  if (filters.experience) {
    filtered = filtered.filter(
      c => c.experience >= filters.experience!.min && c.experience <= filters.experience!.max
    )
  }

  if (filters.location) {
    filtered = filtered.filter(c =>
      c.location?.toLowerCase().includes(filters.location!.toLowerCase())
    )
  }

  if (filters.availability) {
    filtered = filtered.filter(c => c.availability === filters.availability)
  }

  return filtered
}

// Discovery

/**
 * Generate discovery recommendations
 */
export function generateDiscoveryRecommendations(
  userInterests: string[],
  allContent: DiscoveryContent[],
  limit: number = 10
): DiscoveryContent[] {
  return allContent
    .map(content => ({
      ...content,
      score: calculateDiscoveryScore(content, userInterests),
    }))
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, limit)
    .map(({ score, ...content }) => content)
}

/**
 * Calculate discovery score for content
 */
function calculateDiscoveryScore(content: DiscoveryContent, userInterests: string[]): number {
  let score = content.popularityScore * 0.5 // 50% based on popularity

  // 50% based on interest match
  const interestMatch = userInterests.filter(
    interest => content.title.toLowerCase().includes(interest.toLowerCase()) ||
    content.description?.toLowerCase().includes(interest.toLowerCase())
  ).length

  score += (interestMatch / Math.max(userInterests.length, 1)) * 0.5

  return Math.min(score, 1.0)
}

/**
 * Get trending content
 */
export function getTrendingContent(
  content: DiscoveryContent[],
  hours: number = 24,
  limit: number = 10
): DiscoveryContent[] {
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000)

  return content
    .filter(c => new Date(c.timestamp) > cutoff)
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limit)
}

// Suggestions

/**
 * Generate search suggestions
 */
export function generateSearchSuggestions(
  recentSearches: string[],
  trendingTopics: string[],
  userConnections: string[] = []
): SearchSuggestion[] {
  const suggestions: SearchSuggestion[] = []

  // Add recent searches
  recentSearches.slice(0, 3).forEach(search => {
    suggestions.push({
      text: search,
      type: 'recent',
    })
  })

  // Add trending topics
  trendingTopics.slice(0, 3).forEach(topic => {
    suggestions.push({
      text: topic,
      type: 'trending',
    })
  })

  return suggestions
}

/**
 * Save search query
 */
export function saveSearchQuery(query: string, savedSearches: string[]): string[] {
  // Remove duplicate if exists
  const filtered = savedSearches.filter(s => s !== query)
  // Add to front and limit to 20
  return [query, ...filtered].slice(0, 20)
}

/**
 * Get recent searches
 */
export function getRecentSearches(savedSearches: string[], limit: number = 10): string[] {
  return savedSearches.slice(0, limit)
}

// Analytics

/**
 * Track search metric
 */
export function createSearchMetric(query: string, resultsCount: number) {
  return {
    query,
    resultsCount,
    timestamp: new Date().toISOString(),
    userEngaged: false,
  }
}

/**
 * Calculate search effectiveness
 */
export function calculateSearchEffectiveness(
  metrics: Array<{ resultsCount: number; userEngaged: boolean }>
): number {
  if (metrics.length === 0) return 0

  const engagedCount = metrics.filter(m => m.userEngaged).length
  return (engagedCount / metrics.length) * 100
}

/**
 * Get popular search terms
 */
export function getPopularSearchTerms(
  searches: Array<{ query: string; resultsCount: number }>,
  limit: number = 10
): string[] {
  const frequency = new Map<string, number>()

  searches.forEach(s => {
    frequency.set(s.query, (frequency.get(s.query) || 0) + 1)
  })

  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([query]) => query)
}

// Highlighting

/**
 * Highlight search terms in text
 */
export function highlightSearchTerms(text: string, query: string): string {
  const tokens = tokenizeQuery(query)
  let highlighted = text

  tokens.forEach(token => {
    const regex = new RegExp(`(${token})`, 'gi')
    highlighted = highlighted.replace(regex, '<mark>$1</mark>')
  })

  return highlighted
}

/**
 * Extract matching fields from search result
 */
export function extractMatchedFields(
  result: SearchResult,
  query: string
): string[] {
  const tokens = tokenizeQuery(query)
  const matched: string[] = []

  if (result.title.toLowerCase().includes(tokens[0])) {
    matched.push('title')
  }
  if (result.subtitle?.toLowerCase().includes(tokens[0])) {
    matched.push('subtitle')
  }
  if (result.description?.toLowerCase().includes(tokens[0])) {
    matched.push('description')
  }

  return matched
}
