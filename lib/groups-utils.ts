/**
 * Groups & Communities System Utilities
 * Handles group management, membership, events, and moderation
 */

export interface Group {
  id: string
  name: string
  description: string
  image?: string
  coverImage?: string
  type: 'public' | 'private' | 'invite-only'
  createdAt: string
  createdBy: string
  memberCount: number
  postCount: number
  rules?: string[]
  tags?: string[]
  isVerified?: boolean
}

export interface GroupMember {
  id: string
  userId: string
  groupId: string
  role: 'owner' | 'admin' | 'moderator' | 'member'
  joinedAt: string
  user: {
    id: string
    name: string
    headline: string
    image?: string
  }
}

export interface GroupPost {
  id: string
  groupId: string
  authorId: string
  author: {
    id: string
    name: string
    headline: string
    image?: string
  }
  content: string
  image?: string
  createdAt: string
  likeCount: number
  commentCount: number
  isPinned?: boolean
  liked?: boolean
}

export interface GroupEvent {
  id: string
  groupId: string
  title: string
  description: string
  type: 'webinar' | 'meetup' | 'workshop' | 'conference'
  startDate: string
  endDate?: string
  location?: string
  isVirtual: boolean
  meetingLink?: string
  maxAttendees?: number
  attendeeCount: number
  createdBy: string
  image?: string
}

export interface GroupInvitation {
  id: string
  groupId: string
  inviterId: string
  inviteeId: string
  status: 'pending' | 'accepted' | 'declined'
  createdAt: string
  message?: string
}

export interface GroupRequest {
  id: string
  groupId: string
  userId: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  message?: string
}

// Group Management

/**
 * Validate group creation data
 */
export function validateGroupData(data: Partial<Group>): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!data.name || data.name.trim().length < 3) {
    errors.push('Group name must be at least 3 characters')
  }

  if (data.name && data.name.length > 100) {
    errors.push('Group name must be less than 100 characters')
  }

  if (!data.description || data.description.trim().length < 10) {
    errors.push('Description must be at least 10 characters')
  }

  if (data.description && data.description.length > 500) {
    errors.push('Description must be less than 500 characters')
  }

  if (!data.type || !['public', 'private', 'invite-only'].includes(data.type)) {
    errors.push('Invalid group type')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Format group for display
 */
export function formatGroupForDisplay(group: Group): Group {
  return {
    ...group,
    description: group.description.trim(),
    name: group.name.trim(),
  }
}

/**
 * Check if user can post in group
 */
export function canPostInGroup(memberRole: GroupMember['role'], groupType: Group['type']): boolean {
  if (groupType === 'invite-only') {
    return ['owner', 'admin', 'moderator', 'member'].includes(memberRole)
  }
  return true
}

/**
 * Check if user can moderate group
 */
export function canModerateGroup(memberRole: GroupMember['role']): boolean {
  return ['owner', 'admin', 'moderator'].includes(memberRole)
}

/**
 * Check if user is group admin
 */
export function isGroupAdmin(memberRole: GroupMember['role']): boolean {
  return ['owner', 'admin'].includes(memberRole)
}

/**
 * Get member role badge color
 */
export function getMemberRoleBadgeColor(role: GroupMember['role']): string {
  const colors = {
    owner: 'bg-purple-100 text-purple-800',
    admin: 'bg-blue-100 text-blue-800',
    moderator: 'bg-green-100 text-green-800',
    member: 'bg-gray-100 text-gray-800',
  }
  return colors[role]
}

// Group Posts

/**
 * Validate group post content
 */
export function validateGroupPost(content: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!content || content.trim().length === 0) {
    errors.push('Post content cannot be empty')
  }

  if (content.length > 3000) {
    errors.push('Post content must be less than 3000 characters')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Sort group posts (pinned first, then by date)
 */
export function sortGroupPosts(posts: GroupPost[]): GroupPost[] {
  return [...posts].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1
    if (!a.isPinned && b.isPinned) return 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

// Events

/**
 * Validate event data
 */
export function validateEventData(event: Partial<GroupEvent>): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!event.title || event.title.trim().length < 3) {
    errors.push('Event title must be at least 3 characters')
  }

  if (!event.description || event.description.trim().length < 10) {
    errors.push('Event description must be at least 10 characters')
  }

  if (!event.startDate) {
    errors.push('Start date is required')
  }

  if (event.startDate && new Date(event.startDate) < new Date()) {
    errors.push('Start date must be in the future')
  }

  if (event.endDate && event.startDate && new Date(event.endDate) < new Date(event.startDate)) {
    errors.push('End date must be after start date')
  }

  if (!event.isVirtual && !event.location) {
    errors.push('Location is required for in-person events')
  }

  if (event.isVirtual && !event.meetingLink) {
    errors.push('Meeting link is required for virtual events')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Check if event is upcoming
 */
export function isUpcomingEvent(event: GroupEvent): boolean {
  return new Date(event.startDate) > new Date()
}

/**
 * Check if event is ongoing
 */
export function isOngoingEvent(event: GroupEvent): boolean {
  const now = new Date()
  const start = new Date(event.startDate)
  const end = event.endDate ? new Date(event.endDate) : null

  return start <= now && (!end || end >= now)
}

/**
 * Format event date range
 */
export function formatEventDateRange(event: GroupEvent): string {
  const start = new Date(event.startDate)
  const end = event.endDate ? new Date(event.endDate) : null

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  if (!end) {
    return formatDate(start)
  }

  // Same day
  if (start.toDateString() === end.toDateString()) {
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} ${start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  }

  return `${formatDate(start)} - ${formatDate(end)}`
}

/**
 * Check if event is full
 */
export function isEventFull(event: GroupEvent): boolean {
  return event.maxAttendees ? event.attendeeCount >= event.maxAttendees : false
}

// Membership

/**
 * Filter members by role
 */
export function filterMembersByRole(
  members: GroupMember[],
  role: GroupMember['role']
): GroupMember[] {
  return members.filter(m => m.role === role)
}

/**
 * Search members
 */
export function searchMembers(members: GroupMember[], query: string): GroupMember[] {
  const lowerQuery = query.toLowerCase()
  return members.filter(
    m =>
      m.user.name.toLowerCase().includes(lowerQuery) ||
      m.user.headline?.toLowerCase().includes(lowerQuery)
  )
}

/**
 * Sort members by role hierarchy
 */
export function sortMembersByRole(members: GroupMember[]): GroupMember[] {
  const roleOrder = { owner: 0, admin: 1, moderator: 2, member: 3 }
  return [...members].sort((a, b) => roleOrder[a.role] - roleOrder[b.role])
}

// Analytics

/**
 * Calculate group activity score
 */
export function calculateGroupActivityScore(group: Group): number {
  const memberWeight = 0.4
  const postWeight = 0.6

  const memberScore = Math.min(group.memberCount / 1000, 1)
  const postScore = Math.min(group.postCount / 500, 1)

  return memberScore * memberWeight + postScore * postWeight
}

/**
 * Get group growth rate
 */
export function calculateGroupGrowthRate(
  currentMembers: number,
  previousMembers: number
): number {
  if (previousMembers === 0) return 100
  return ((currentMembers - previousMembers) / previousMembers) * 100
}

/**
 * Generate group statistics
 */
export function generateGroupStats(group: Group, posts: GroupPost[], members: GroupMember[]) {
  const activeMembers = members.filter(m => {
    // Members who joined in last 30 days
    const joinedDate = new Date(m.joinedAt)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    return joinedDate > thirtyDaysAgo
  }).length

  const recentPosts = posts.filter(p => {
    const postDate = new Date(p.createdAt)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    return postDate > sevenDaysAgo
  }).length

  const totalEngagement = posts.reduce((sum, p) => sum + p.likeCount + p.commentCount, 0)

  return {
    memberCount: group.memberCount,
    activeMembers,
    postCount: group.postCount,
    recentPosts,
    totalEngagement,
    averageEngagementPerPost: posts.length > 0 ? totalEngagement / posts.length : 0,
  }
}

// Invitations & Requests

/**
 * Validate invitation message
 */
export function validateInvitationMessage(message: string): { isValid: boolean; error?: string } {
  if (message && message.length > 300) {
    return { isValid: false, error: 'Invitation message must be less than 300 characters' }
  }
  return { isValid: true }
}

/**
 * Format time since request
 */
export function getTimeSinceRequest(createdAt: string): string {
  const date = new Date(createdAt)
  const now = new Date()
  const diff = now.getTime() - date.getTime()

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (minutes > 0) return `${minutes}m ago`
  return 'just now'
}
