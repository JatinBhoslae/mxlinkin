/**
 * Admin & Moderation Utilities
 * Handles user management, content moderation, appeals, and admin actions
 */

export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'appealed' | 'resolved'
export type ModerationActionType = 'warning' | 'suspend' | 'ban' | 'remove_content' | 'shadow_ban'
export type ReportReason = 'harassment' | 'hate_speech' | 'misinformation' | 'spam' | 'adult_content' | 'violence' | 'copyright' | 'other'
export type UserStatus = 'active' | 'suspended' | 'banned' | 'flagged' | 'under_review'

export interface ModerationReport {
  id: string
  reporterId: string
  reportedUserId?: string
  reportedPostId?: string
  reportedCommentId?: string
  reason: ReportReason
  description: string
  status: ModerationStatus
  priority: 'low' | 'medium' | 'high' | 'urgent'
  evidence?: string[] // URLs to screenshots, etc.
  createdAt: string
  updatedAt: string
  resolvedAt?: string
  resolutionNotes?: string
  moderatorId?: string
}

export interface ModerationAction {
  id: string
  targetUserId: string
  action: ModerationActionType
  reason: string
  duration?: number // in days, null = permanent
  createdAt: string
  createdBy: string // admin/moderator user ID
  appealable: boolean
  appealDeadline?: string
}

export interface Appeal {
  id: string
  userId: string
  actionId: string
  reason: string
  evidence?: string[]
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  reviewedAt?: string
  reviewedBy?: string
  reviewNotes?: string
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'super_admin' | 'moderator' | 'support_agent'
  permissions: AdminPermission[]
  isActive: boolean
  createdAt: string
  lastActivity?: string
}

export interface AdminPermission {
  action: string
  resource: string
  canCreate: boolean
  canRead: boolean
  canUpdate: boolean
  canDelete: boolean
}

export interface ModerationStats {
  totalReports: number
  pendingReports: number
  resolvedReports: number
  actionsThisMonth: number
  appealsThisMonth: number
  averageResolutionTime: number
  reportsByReason: Record<ReportReason, number>
  actionsByType: Record<ModerationActionType, number>
}

export interface AdminActivityLog {
  id: string
  adminId: string
  action: string
  targetType: 'user' | 'post' | 'comment' | 'report' | 'appeal'
  targetId: string
  changes?: Record<string, any>
  timestamp: string
  ipAddress?: string
}

/**
 * Get moderation priority color
 */
export function getModerationPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'gray',
    medium: 'yellow',
    high: 'orange',
    urgent: 'red',
  }
  return colors[priority] || 'gray'
}

/**
 * Get moderation status label
 */
export function getModerationStatusLabel(status: ModerationStatus): string {
  const labels: Record<ModerationStatus, string> = {
    pending: 'Awaiting Review',
    approved: 'Approved',
    rejected: 'Rejected',
    appealed: 'Under Appeal',
    resolved: 'Resolved',
  }
  return labels[status] || status
}

/**
 * Get report reason label
 */
export function getReportReasonLabel(reason: ReportReason): string {
  const labels: Record<ReportReason, string> = {
    harassment: 'Harassment',
    hate_speech: 'Hate Speech',
    misinformation: 'Misinformation',
    spam: 'Spam',
    adult_content: 'Adult Content',
    violence: 'Violence',
    copyright: 'Copyright Violation',
    other: 'Other',
  }
  return labels[reason] || reason
}

/**
 * Get action label
 */
export function getActionLabel(action: ModerationActionType): string {
  const labels: Record<ModerationActionType, string> = {
    warning: 'Warning',
    suspend: 'Suspend',
    ban: 'Ban',
    remove_content: 'Remove Content',
    shadow_ban: 'Shadow Ban',
  }
  return labels[action] || action
}

/**
 * Format action duration
 */
export function formatActionDuration(days?: number): string {
  if (!days) return 'Permanent'
  if (days === 1) return '1 day'
  if (days === 7) return '1 week'
  if (days === 30) return '1 month'
  if (days === 365) return '1 year'
  return `${days} days`
}

/**
 * Calculate resolution time
 */
export function calculateResolutionTime(createdAt: string, resolvedAt: string): number {
  const created = new Date(createdAt).getTime()
  const resolved = new Date(resolvedAt).getTime()
  return Math.round((resolved - created) / (1000 * 60 * 60)) // in hours
}

/**
 * Check if appeal is still valid
 */
export function isAppealValid(appealDeadline?: string): boolean {
  if (!appealDeadline) return false
  return new Date() < new Date(appealDeadline)
}

/**
 * Sort reports by priority and date
 */
export function sortReports(reports: ModerationReport[]): ModerationReport[] {
  const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }
  const statusOrder: Record<ModerationStatus, number> = { pending: 0, appealed: 1, approved: 2, rejected: 3, resolved: 4 }

  return [...reports].sort((a, b) => {
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status]
    }
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority]
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

/**
 * Filter reports by criteria
 */
export function filterReports(
  reports: ModerationReport[],
  filters: {
    status?: ModerationStatus
    reason?: ReportReason
    priority?: string
    dateFrom?: string
    dateTo?: string
  }
): ModerationReport[] {
  return reports.filter((report) => {
    if (filters.status && report.status !== filters.status) return false
    if (filters.reason && report.reason !== filters.reason) return false
    if (filters.priority && report.priority !== filters.priority) return false
    if (filters.dateFrom && new Date(report.createdAt) < new Date(filters.dateFrom)) return false
    if (filters.dateTo && new Date(report.createdAt) > new Date(filters.dateTo)) return false
    return true
  })
}

/**
 * Calculate moderation stats
 */
export function calculateModerationStats(reports: ModerationReport[]): ModerationStats {
  const stats: ModerationStats = {
    totalReports: reports.length,
    pendingReports: reports.filter((r) => r.status === 'pending').length,
    resolvedReports: reports.filter((r) => r.status === 'resolved').length,
    actionsThisMonth: 0,
    appealsThisMonth: 0,
    averageResolutionTime: 0,
    reportsByReason: {} as Record<ReportReason, number>,
    actionsByType: {} as Record<ModerationActionType, number>,
  }

  // Count by reason
  const reasonCounts: Record<ReportReason, number> = {
    harassment: 0,
    hate_speech: 0,
    misinformation: 0,
    spam: 0,
    adult_content: 0,
    violence: 0,
    copyright: 0,
    other: 0,
  }
  reports.forEach((r) => {
    reasonCounts[r.reason]++
  })
  stats.reportsByReason = reasonCounts

  // Calculate average resolution time
  const resolvedReports = reports.filter((r) => r.status === 'resolved' && r.resolvedAt)
  if (resolvedReports.length > 0) {
    const totalTime = resolvedReports.reduce(
      (sum, r) => sum + calculateResolutionTime(r.createdAt, r.resolvedAt!),
      0
    )
    stats.averageResolutionTime = Math.round(totalTime / resolvedReports.length)
  }

  return stats
}
