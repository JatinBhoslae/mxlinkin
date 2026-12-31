'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo } from 'react'
import { useToast } from '@/components/ui/Toast'

interface Notification {
  id: string,
  type: string,
  priority: string,
  title: string,
  message: string,
  timestamp: string,
  read: boolean
  sender?: {
    name: string,
    avatar: string,
    headline: string
  }
  actionUrl?: string
  metadata?: {
    engagement: number,
    relevanceScore: number,
    timeDecay: number,
    userInteractionHistory: number
  }
}

interface NotificationPreferences {
  emailEnabled: boolean,
  pushEnabled: boolean,
  batchingEnabled: boolean,
  batchInterval: number,
  priorityFilter: 'all' | 'high' | 'critical'
}

export default function SmartNotificationsPage() {
  const { showToast } = useToast()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [activeTab, setActiveTab] = useState<'prioritized' | 'all' | 'unread'>('prioritized')
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailEnabled: true,
    pushEnabled: true,
    batchingEnabled: false,
    batchInterval: 30,
    priorityFilter: 'all'
  })

  useEffect(() => {
    fetchNotifications()
    fetchPreferences()

    // Real-time updates via polling (30 second interval)
    const pollInterval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(pollInterval)
  }, [])

  const weights = useMemo(() => ({
    engagement: 0.3,
    relevanceScore: 0.35,
    timeDecay: 0.2,
    userInteractionHistory: 0.15
  }), [])

  const calculatePriorityScore = useMemo(() => (notification: Notification): number => {
    if (!notification.metadata) return 0

    return (
      (notification.metadata.engagement || 0) * weights.engagement +
      (notification.metadata.relevanceScore || 0) * weights.relevanceScore +
      (notification.metadata.timeDecay || 0) * weights.timeDecay +
      (notification.metadata.userInteractionHistory || 0) * weights.userInteractionHistory
    )
  }, [weights])

  const filteredNotifications = useMemo(() => {
    let filtered = [...notifications]

    // Filter by read status
    if (activeTab === 'unread') {
      filtered = filtered.filter(n => !n.read)
    }

    // Filter by priority
    if (preferences.priorityFilter !== 'all') {
      if (preferences.priorityFilter === 'high') {
        filtered = filtered.filter(n => ['high', 'critical'].includes(n.priority))
      } else if (preferences.priorityFilter === 'critical') {
        filtered = filtered.filter(n => n.priority === 'critical')
      }
    }

    // Sort by priority score
    if (activeTab === 'prioritized') {
      filtered.sort((a, b) => {
        const scoreA = calculatePriorityScore(a)
        const scoreB = calculatePriorityScore(b)
        return scoreB - scoreA
      })
    } else {
      // Sort by timestamp
      filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    }

    return filtered
  }, [notifications, activeTab, preferences.priorityFilter, calculatePriorityScore])

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 800))

      const mockNotifications: Notification[] = [
        {
          id: '1',
          type: 'job',
          priority: 'critical',
          title: 'Job Opportunity',
          message: 'You match a job at Google for Senior Product Manager',
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          read: false,
          sender: {
            name: 'Google Recruiter',
            avatar: '/avatars/google.jpg',
            headline: 'Recruiting Manager at Google'
          },
          actionUrl: '/jobs/123',
          metadata: {
            engagement: 0.95,
            relevanceScore: 0.90,
            timeDecay: 0.95,
            userInteractionHistory: 0.85
          }
        }, {
          id: '2',
          type: 'connection',
          priority: 'high',
          title: 'Connection Request',
          message: 'Sarah Johnson wants to connect with you',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          read: false,
          sender: {
            name: 'Sarah Johnson',
            avatar: '/avatars/sarah.jpg',
            headline: 'Senior Product Manager at Meta'
          },
          metadata: {
            engagement: 0.82,
            relevanceScore: 0.78,
            timeDecay: 0.75,
            userInteractionHistory: 0.70
          }
        }, {
          id: '3',
          type: 'message',
          priority: 'high',
          title: 'New Message',
          message: 'Alex Chen sent you a message about the React project',
          timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
          read: false,
          sender: {
            name: 'Alex Chen',
            avatar: '/avatars/alex.jpg',
            headline: 'Lead Developer at Stripe'
          },
          actionUrl: '/messaging/456',
          metadata: {
            engagement: 0.88,
            relevanceScore: 0.75,
            timeDecay: 0.68,
            userInteractionHistory: 0.90
          }
        }, {
          id: '4',
          type: 'post',
          priority: 'medium',
          title: 'Post Engagement',
          message: 'Your post about TypeScript best practices has 50 reactions',
          timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
          read: false,
          actionUrl: '/posts/789',
          metadata: {
            engagement: 0.65,
            relevanceScore: 0.60,
            timeDecay: 0.45,
            userInteractionHistory: 0.55
          }
        }, {
          id: '5',
          type: 'endorsement',
          priority: 'low',
          title: 'Skill Endorsement',
          message: 'John Doe endorsed you for JavaScript',
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          read: true,
          sender: {
            name: 'John Doe',
            avatar: '/avatars/john.jpg',
            headline: 'Software Engineer at Amazon'
          },
          metadata: {
            engagement: 0.35,
            relevanceScore: 0.40,
            timeDecay: 0.20,
            userInteractionHistory: 0.30
          }
        }
      ]

      setNotifications(mockNotifications)
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
      showToast('Failed to load notifications', 'error')
    } finally {
      setLoading(false)
    }
  }
  const fetchPreferences = async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
    } catch (error) {
      console.error('Failed to fetch preferences:', error)
    }
  }

  const markAsRead = async (id: string) => {
    try {
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: true } : n))
      )
    } catch (error) {
      console.error('Failed to mark as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      showToast('All notifications marked as read', 'success')
    } catch (error) {
      console.error('Failed to mark all as read:', error)
      showToast('Failed to mark all as read', 'error')
    }
  }

  const updatePreferences = async (updates: Partial<NotificationPreferences>) => {
    try {
      setPreferences(prev => ({ ...prev, ...updates }))
      showToast('Preferences updated', 'success')
    } catch (error) {
      console.error('Failed to update preferences:', error)
      showToast('Failed to update preferences', 'error')
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'text-red-600 bg-red-100'
      case 'high': return 'text-orange-600 bg-orange-100'
      case 'medium': return 'text-yellow-600 bg-yellow-100'
      case 'low': return 'text-gray-600 bg-gray-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'job':
        return (
          <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
          </svg>
        )
      case 'message':
        return (
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
            <path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z" />
          </svg>
        )
      case 'connection':
        return (
          <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
          </svg>
        )
      case 'like':
        return (
          <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
          </svg>
        )
      default:
        return (
          <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
          </svg>
        )
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading notifications...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8" role="main" aria-label="Smart notifications">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6" role="region" aria-label="Notifications header">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Smart Notifications</h1>
              <p className="text-gray-600 mt-2">
                AI-powered priority sorting • {notifications.filter(n => !n.read).length} unread
              </p>
            </div>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Toggle notification settings"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>

          {showSettings && (
            <div className="mt-6 pt-6 border-t border-gray-200 grid grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.emailEnabled}
                    onChange={(e) => updatePreferences({ emailEnabled: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                    aria-label="Enable email notifications"
                  />
                  <span className="text-sm text-gray-700">Email notifications</span>
                </label>
              </div>

              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.pushEnabled}
                    onChange={(e) => updatePreferences({ pushEnabled: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                    aria-label="Enable push notifications"
                  />
                  <span className="text-sm text-gray-700">Push notifications</span>
                </label>
              </div>

              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.batchingEnabled}
                    onChange={(e) => updatePreferences({ batchingEnabled: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                    aria-label="Enable notification batching"
                  />
                  <span className="text-sm text-gray-700">Batch notifications</span>
                </label>
              </div>

              {preferences.batchingEnabled && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Batch Interval (minutes)
                  </label>
                  <select
                    value={preferences.batchInterval}
                    onChange={(e) => updatePreferences({ batchInterval: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    aria-label="Select batch interval in minutes"
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority Filter
                </label>
                <select
                  value={preferences.priorityFilter}
                  onChange={(e) => updatePreferences({ priorityFilter: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  aria-label="Filter notifications by priority level"
                >
                  <option value="all">All priorities</option>
                  <option value="high">High & Critical only</option>
                  <option value="critical">Critical only</option>
                </select>
              </div>
            </div>
          )}, {/* Tabs */}
          <div className="flex items-center gap-4 border-b border-gray-200 mt-6">
            <button
              onClick={() => setActiveTab('prioritized')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'prioritized'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
              aria-selected={activeTab === 'prioritized'}
              role="tab"
            >
              Prioritized
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'all'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
              aria-selected={activeTab === 'all'}
              role="tab"
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setActiveTab('unread')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'unread'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
              aria-selected={activeTab === 'unread'}
              role="tab"
            >
              Unread ({notifications.filter(n => !n.read).length})
            </button>
            <button
              onClick={markAllAsRead}
              className="ml-auto text-sm text-blue-600 hover:text-blue-700 font-medium"
              aria-label="Mark all notifications as read"
            >
              Mark all as read
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3" role="feed" aria-label="Notifications list">
          {filteredNotifications.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <p className="text-gray-600">No notifications to show</p>
            </div>
          ) : (
            filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                role="article"
                aria-label={`${notification.title}: ${notification.message}. Priority: ${notification.priority}. ${!notification.read ? 'Unread' : 'Read'}`}
                className={`bg-white rounded-lg shadow-sm p-4 border-l-4 transition-all hover:shadow-md ${
                  notification.priority === 'critical' ? 'border-red-500' :
                  notification.priority === 'high' ? 'border-orange-500' :
                  notification.priority === 'medium' ? 'border-yellow-500' :
                  'border-gray-300'
                } ${!notification.read ? 'bg-blue-50' : ''}`}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                    {getTypeIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h3 className="text-base font-semibold text-gray-900">{notification.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                      </div>
                      <span className={`flex-shrink-0 px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(notification.priority)}`}>
                        {notification.priority}
                      </span>
                    </div>

                    {notification.sender && (
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 bg-gray-200 rounded-full" />
                        <span className="text-sm text-gray-700">{notification.sender.name}</span>
                        <span className="text-xs text-gray-500">• {notification.sender.headline}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-gray-500">{formatTimestamp(notification.timestamp)}</span>
                      
                      {activeTab === 'prioritized' && notification.metadata && (
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span title="Priority Score">
                            Score: {(calculatePriorityScore(notification) * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        {!notification.read && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                            aria-label={`Mark "${notification.title}" as read`}
                          >
                            Mark as read
                          </button>
                        )}, {notification.actionUrl && (
                          <a
                            href={notification.actionUrl}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                            aria-label={`View ${notification.type}`}
                          >
                            View →
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ML Info Panel */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6 mt-6 border border-purple-200">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">AI-Powered Prioritization</h3>
              <p className="text-sm text-gray-700">
                Your notifications are intelligently sorted using machine learning. Priority scores are calculated based on:
              </p>
              <ul className="mt-2 space-y-1 text-sm text-gray-600">
                <li>• <strong>Engagement Score:</strong> How likely you are to interact with this type of notification</li>
                <li>• <strong>Relevance Score:</strong> How relevant the content is to your interests and activity</li>
                <li>• <strong>Time Decay:</strong> How time-sensitive the notification is</li>
                <li>• <strong>User History:</strong> Your past interactions with similar notifications</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}