/**
 * Integrations Utilities
 * Handles third-party integrations (CRM, Calendar, ATS, etc.)
 */

export type IntegrationType = 'crm' | 'calendar' | 'ats' | 'email' | 'slack' | 'teams' | 'salesforce' | 'hubspot'
export type IntegrationStatus = 'connected' | 'disconnected' | 'error' | 'pending_auth'

export interface Integration {
  id: string
  userId: string
  type: IntegrationType
  status: IntegrationStatus
  name: string
  description: string
  config: Record<string, any>
  accessToken?: string
  refreshToken?: string
  expiresAt?: string
  lastSyncAt?: string
  createdAt: string
  updatedAt: string
}

export interface IntegrationCredentials {
  apiKey?: string
  clientId?: string
  clientSecret?: string
  username?: string
  password?: string
  oauthToken?: string
}

export interface SyncLog {
  id: string
  integrationId: string
  status: 'success' | 'failed' | 'in_progress'
  syncedRecords: number
  failedRecords: number
  syncType: 'full' | 'incremental'
  startedAt: string
  completedAt?: string
  error?: string
}

export interface CRMConfig {
  provider: 'salesforce' | 'hubspot' | 'pipedrive' | 'custom'
  endpoint: string
  syncContacts: boolean
  syncDeals: boolean
  autoSync: boolean
  syncInterval: number // in minutes
}

export interface CalendarConfig {
  provider: 'google' | 'outlook' | 'ical'
  syncEvents: boolean
  autoSync: boolean
  calendarId: string
}

export interface ATSConfig {
  provider: 'lever' | 'greenhouse' | 'workday' | 'custom'
  endpoint: string
  syncJobPosts: boolean
  syncApplications: boolean
  autoSync: boolean
}

export interface WebhookEvent {
  id: string
  integrationId: string
  eventType: string
  payload: Record<string, any>
  status: 'delivered' | 'failed' | 'pending'
  attemptCount: number
  createdAt: string
  deliveredAt?: string
}

export interface IntegrationStats {
  totalIntegrations: number
  activeIntegrations: number
  errorIntegrations: number
  lastSyncTime: string
  totalRecordsSynced: number
  successRate: number
}

/**
 * Get integration icon
 */
export function getIntegrationIcon(type: IntegrationType): string {
  const icons: Record<IntegrationType, string> = {
    crm: '📊',
    calendar: '📅',
    ats: '👥',
    email: '✉️',
    slack: '💬',
    teams: '👔',
    salesforce: '☁️',
    hubspot: '🎯',
  }
  return icons[type] || '🔗'
}

/**
 * Get integration name
 */
export function getIntegrationName(type: IntegrationType): string {
  const names: Record<IntegrationType, string> = {
    crm: 'CRM',
    calendar: 'Calendar',
    ats: 'ATS',
    email: 'Email',
    slack: 'Slack',
    teams: 'Microsoft Teams',
    salesforce: 'Salesforce',
    hubspot: 'HubSpot',
  }
  return names[type] || type
}

/**
 * Get integration color
 */
export function getIntegrationColor(type: IntegrationType): string {
  const colors: Record<IntegrationType, string> = {
    crm: 'blue',
    calendar: 'orange',
    ats: 'purple',
    email: 'red',
    slack: 'green',
    teams: 'blue',
    salesforce: 'indigo',
    hubspot: 'orange',
  }
  return colors[type] || 'gray'
}

/**
 * Get status badge color
 */
export function getStatusColor(status: IntegrationStatus): string {
  const colors: Record<IntegrationStatus, string> = {
    connected: 'green',
    disconnected: 'gray',
    error: 'red',
    pending_auth: 'yellow',
  }
  return colors[status] || 'gray'
}

/**
 * Get status label
 */
export function getStatusLabel(status: IntegrationStatus): string {
  const labels: Record<IntegrationStatus, string> = {
    connected: 'Connected',
    disconnected: 'Disconnected',
    error: 'Error',
    pending_auth: 'Pending Auth',
  }
  return labels[status] || status
}

/**
 * Sort integrations by status
 */
export function sortIntegrations(integrations: Integration[]): Integration[] {
  const statusOrder: Record<IntegrationStatus, number> = {
    connected: 0,
    pending_auth: 1,
    error: 2,
    disconnected: 3,
  }
  return [...integrations].sort((a, b) => {
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status]
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  })
}

/**
 * Filter integrations
 */
export function filterIntegrations(
  integrations: Integration[],
  filters: {
    status?: IntegrationStatus
    type?: IntegrationType
  }
): Integration[] {
  return integrations.filter((integration) => {
    if (filters.status && integration.status !== filters.status) return false
    if (filters.type && integration.type !== filters.type) return false
    return true
  })
}

/**
 * Calculate integration stats
 */
export function calculateIntegrationStats(integrations: Integration[]): IntegrationStats {
  const active = integrations.filter((i) => i.status === 'connected').length
  const errors = integrations.filter((i) => i.status === 'error').length

  return {
    totalIntegrations: integrations.length,
    activeIntegrations: active,
    errorIntegrations: errors,
    lastSyncTime: integrations
      .filter((i) => i.lastSyncAt)
      .sort((a, b) => new Date(b.lastSyncAt!).getTime() - new Date(a.lastSyncAt!).getTime())[0]?.lastSyncAt || 'Never',
    totalRecordsSynced: 0,
    successRate: integrations.length > 0 ? Math.round((active / integrations.length) * 100) : 0,
  }
}

/**
 * Validate integration credentials
 */
export function validateCredentials(type: IntegrationType, credentials: IntegrationCredentials): boolean {
  switch (type) {
    case 'salesforce':
      return !!(credentials.clientId && credentials.clientSecret)
    case 'hubspot':
      return !!credentials.apiKey
    case 'slack':
      return !!credentials.oauthToken
    case 'email':
      return !!(credentials.username && credentials.password)
    default:
      return !!credentials.apiKey || !!credentials.clientId
  }
}

/**
 * Get OAuth URL for integration
 */
export function getOAuthUrl(type: IntegrationType, clientId: string, redirectUri: string): string {
  const baseUrls: Record<IntegrationType, string> = {
    salesforce: 'https://login.salesforce.com/services/oauth2/authorize',
    hubspot: 'https://app.hubspot.com/oauth/authorize',
    slack: 'https://slack.com/oauth_authorize',
    teams: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    crm: '',
    calendar: '',
    ats: '',
    email: '',
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: getDefaultScopes(type),
  })

  return `${baseUrls[type]}?${params}`
}

/**
 * Get default OAuth scopes for integration
 */
export function getDefaultScopes(type: IntegrationType): string {
  const scopes: Record<IntegrationType, string> = {
    salesforce: 'api refresh_token',
    hubspot: 'crm.objects.contacts.read crm.objects.contacts.write',
    slack: 'users:read channels:read',
    teams: 'User.Read Calendars.Read',
    crm: 'crm.read crm.write',
    calendar: 'calendar.read calendar.write',
    ats: 'jobs.read applications.read',
    email: 'mail.read mail.send',
  }
  return scopes[type] || 'default'
}
