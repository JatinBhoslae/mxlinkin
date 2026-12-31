/**
 * Networking System Utilities
 * Handles connections, invitations, recommendations, and network statistics
 */

// Type Definitions
export interface Connection {
  id: string
  userId: string
  connectedUserId: string
  connectedUser: {
    id: string
    name: string
    headline: string
    image?: string
    location?: string
  }
  connectedAt: string
  mutualConnections?: number
  isMutual?: boolean
}

export interface ConnectionInvitation {
  id: string
  senderId: string
  sender: {
    id: string
    name: string
    headline: string
    image?: string
  }
  recipientId: string
  message?: string
  status: 'pending' | 'accepted' | 'declined'
  sentAt: string
  respondedAt?: string
  mutualConnections?: number
}

export interface NetworkStatistics {
  totalConnections: number
  firstDegreeConnections: number
  secondDegreeConnections: number
  thirdDegreeConnections: number
  pendingInvitations: number
  sentInvitations: number
  topIndustries: string[]
  topLocations: string[]
  connectionGrowth: {
    thisMonth: number
    thisQuarter: number
    thisYear: number
  }
}

export interface ConnectionRecommendation {
  userId: string
  name: string
  headline: string
  image?: string
  location?: string
  mutualConnections: number
  mutualConnectionsList: Array<{
    id: string
    name: string
  }>
  connectingFactor: number // 0-1 score
  reason: string // "You both know X", "Similar location", etc.
}

export interface NetworkInsight {
  type: 'growth' | 'engagement' | 'milestone' | 'opportunity'
  title: string
  description: string
  icon: string
  actionUrl?: string
  timestamp: string
}

// Connection Management Utilities

/**
 * Calculate network size including indirect connections
 */
export function calculateNetworkSize(
  firstDegree: number,
  secondDegree: number,
  thirdDegree: number
): { total: number; breakdown: string } {
  const total = firstDegree + secondDegree + thirdDegree
  return {
    total,
    breakdown: `${firstDegree} direct • ${secondDegree} 2nd degree • ${thirdDegree} 3rd degree`,
  }
}

/**
 * Check if users are connected
 */
export function areConnected(
  currentUserId: string,
  connections: Connection[],
  targetUserId: string
): boolean {
  return connections.some(
    conn => conn.connectedUserId === targetUserId || conn.userId === targetUserId
  )
}

/**
 * Check if invitation already exists or pending
 */
export function hasExistingInvitation(
  invitations: ConnectionInvitation[],
  userId: string,
  targetUserId: string
): ConnectionInvitation | null {
  return (
    invitations.find(
      inv =>
        (inv.senderId === userId && inv.recipientId === targetUserId) ||
        (inv.senderId === targetUserId && inv.recipientId === userId)
    ) || null
  )
}

/**
 * Count mutual connections between two users
 */
export function countMutualConnections(
  userConnections: Connection[],
  otherUserConnections: Connection[]
): number {
  const userIds = new Set(userConnections.map(c => c.connectedUserId))
  return otherUserConnections.filter(c => userIds.has(c.connectedUserId)).length
}

/**
 * Calculate degree of separation
 */
export function calculateDegreeOfSeparation(
  isDirectConnection: boolean,
  mutualCount: number
): 1 | 2 | 3 {
  if (isDirectConnection) return 1
  if (mutualCount > 0) return 2
  return 3
}

// Network Statistics

/**
 * Generate network statistics
 */
export function generateNetworkStats(
  connections: Connection[],
  pendingInvitations: ConnectionInvitation[],
  sentInvitations: ConnectionInvitation[]
): NetworkStatistics {
  const industries = connections
    .map(c => c.connectedUser?.headline?.split('at ')[1] || '')
    .filter(Boolean)
  
  const locations = connections
    .map(c => c.connectedUser?.location)
    .filter(Boolean) as string[]

  const industryFreq = getTopItems(industries, 5)
  const locationFreq = getTopItems(locations, 5)

  return {
    totalConnections: connections.length,
    firstDegreeConnections: connections.length,
    secondDegreeConnections: connections.reduce((sum, c) => sum + (c.mutualConnections || 0), 0),
    thirdDegreeConnections: 0, // Would require additional query
    pendingInvitations: pendingInvitations.filter(i => i.status === 'pending').length,
    sentInvitations: sentInvitations.filter(i => i.status === 'pending').length,
    topIndustries: industryFreq,
    topLocations: locationFreq,
    connectionGrowth: {
      thisMonth: 0, // Would require historical data
      thisQuarter: 0,
      thisYear: 0,
    },
  }
}

/**
 * Get top N items from array by frequency
 */
function getTopItems(items: string[], limit: number): string[] {
  const freq = new Map<string, number>()
  items.forEach(item => freq.set(item, (freq.get(item) || 0) + 1))
  
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([item]) => item)
}

/**
 * Calculate growth rate percentage
 */
export function calculateGrowthRate(previous: number, current: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

/**
 * Generate insights based on network activity
 */
export function generateNetworkInsights(
  stats: NetworkStatistics,
  recentConnections: Connection[]
): NetworkInsight[] {
  const insights: NetworkInsight[] = []

  if (stats.connectionGrowth.thisMonth >= 10) {
    insights.push({
      type: 'growth',
      title: 'Your network is growing fast',
      description: `You've added ${stats.connectionGrowth.thisMonth} connections this month`,
      icon: 'TrendingUp',
      timestamp: new Date().toISOString(),
    })
  }

  if (stats.totalConnections >= 500) {
    insights.push({
      type: 'milestone',
      title: '500+ Connections Milestone',
      description: 'You\'ve reached 500+ connections - great job growing your network!',
      icon: 'Award',
      timestamp: new Date().toISOString(),
    })
  }

  return insights
}

// Connection Recommendations

/**
 * Calculate connection recommendation score
 */
export function calculateRecommendationScore(
  mutualConnections: number,
  sharedIndustry: boolean,
  sameLocation: boolean,
  skillMatch: number
): number {
  let score = 0
  score += Math.min(mutualConnections * 0.15, 0.3) // Up to 30% for mutual connections
  score += sharedIndustry ? 0.25 : 0 // 25% for same industry
  score += sameLocation ? 0.2 : 0 // 20% for location
  score += skillMatch * 0.25 // Up to 25% for skill match
  return Math.min(score, 1)
}

/**
 * Generate connection recommendations
 */
export function generateConnectionRecommendations(
  userConnections: Connection[],
  suggestedUsers: Array<{
    id: string
    name: string
    headline: string
    image?: string
    location?: string
    connections: Connection[]
  }>,
  limit: number = 10
): ConnectionRecommendation[] {
  const userIds = new Set(userConnections.map(c => c.connectedUserId))

  return suggestedUsers
    .filter(u => !userIds.has(u.id))
    .map(user => {
      const mutual = user.connections.filter(c => userIds.has(c.connectedUserId))
      const score = calculateRecommendationScore(
        mutual.length,
        true, // Would check industry
        true, // Would check location
        0.5   // Would calculate from skills
      )

      return {
        userId: user.id,
        name: user.name,
        headline: user.headline,
        image: user.image,
        location: user.location,
        mutualConnections: mutual.length,
        mutualConnectionsList: mutual.map(c => ({
          id: c.connectedUserId,
          name: c.connectedUser.name,
        })),
        connectingFactor: score,
        reason:
          mutual.length > 0
            ? `You both know ${mutual[0].connectedUser.name}`
            : 'Popular in your network',
      }
    })
    .sort((a, b) => b.connectingFactor - a.connectingFactor)
    .slice(0, limit)
}

/**
 * Format connection invitation message
 */
export function formatInvitationMessage(
  senderName: string,
  mutualConnections: number,
  customMessage?: string
): string {
  let message = `${senderName} wants to connect with you`
  
  if (mutualConnections > 0) {
    message += ` (you have ${mutualConnections} mutual connection${mutualConnections > 1 ? 's' : ''})`
  }
  
  if (customMessage) {
    message += `\n\n"${customMessage}"`
  }
  
  return message
}

/**
 * Get reason why users might be connected
 */
export function getConnectionReason(
  mutualConnections: number,
  sameCompany: boolean,
  sameSchool: boolean,
  sameLocation: boolean
): string {
  if (sameCompany) return 'You work at the same company'
  if (sameSchool) return 'You attended the same school'
  if (mutualConnections > 0) return `You have ${mutualConnections} mutual connection${mutualConnections > 1 ? 's' : ''}`
  if (sameLocation) return 'You\'re in the same location'
  return 'Suggested for you'
}

// Validation

/**
 * Validate connection invitation
 */
export function validateConnectionInvitation(data: {
  recipientId?: string
  message?: string
}): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!data.recipientId) {
    errors.push('Recipient ID is required')
  }

  if (data.message && data.message.length > 300) {
    errors.push('Message must be 300 characters or less')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validate connection data
 */
export function validateConnectionData(data: {
  userId?: string
  connectedUserId?: string
}): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!data.userId) errors.push('User ID is required')
  if (!data.connectedUserId) errors.push('Connected user ID is required')

  if (data.userId === data.connectedUserId) {
    errors.push('Cannot connect with yourself')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

// Formatters

/**
 * Format connection for display
 */
export function formatConnection(connection: Connection): Connection {
  return {
    ...connection,
    connectedAt: new Date(connection.connectedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
    }),
  }
}

/**
 * Format invitation for display
 */
export function formatInvitation(
  invitation: ConnectionInvitation
): ConnectionInvitation {
  return {
    ...invitation,
    sentAt: new Date(invitation.sentAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
    }),
  }
}

/**
 * Group connections by mutual count
 */
export function groupConnectionsByMutuals(
  connections: Connection[]
): Map<number, Connection[]> {
  const grouped = new Map<number, Connection[]>()

  connections.forEach(conn => {
    const mutualCount = conn.mutualConnections || 0
    if (!grouped.has(mutualCount)) {
      grouped.set(mutualCount, [])
    }
    grouped.get(mutualCount)!.push(conn)
  })

  return grouped
}

/**
 * Sort connections by relevance
 */
export function sortConnectionsByRelevance(
  connections: Connection[],
  criterion: 'name' | 'mutual' | 'recent'
): Connection[] {
  const sorted = [...connections]

  switch (criterion) {
    case 'name':
      return sorted.sort((a, b) => a.connectedUser.name.localeCompare(b.connectedUser.name))
    case 'mutual':
      return sorted.sort((a, b) => (b.mutualConnections || 0) - (a.mutualConnections || 0))
    case 'recent':
      return sorted.sort((a, b) => new Date(b.connectedAt).getTime() - new Date(a.connectedAt).getTime())
    default:
      return sorted
  }
}
