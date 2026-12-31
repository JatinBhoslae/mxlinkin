'use client'

import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, Trash2, AlertCircle, Loader, Eye } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

interface FlaggedContent {
  id: string
  contentType: 'POST' | 'COMMENT' | 'MESSAGE' | 'PROFILE'
  contentId: string
  authorId: string
  reason: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH'
  content: string
  authorName?: string
  authorImage?: string
  flaggedAt: string
  status: 'PENDING' | 'REVIEWED' | 'APPROVED' | 'REMOVED'
  moderatorNotes?: string
}

export function ContentModerationDashboard() {
  const [flaggedContent, setFlaggedContent] = useState<FlaggedContent[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedContent, setSelectedContent] = useState<FlaggedContent | null>(null)
  const [filter, setFilter] = useState<'PENDING' | 'REVIEWED' | 'ALL'>('PENDING')
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH'>('ALL')
  const [actionInProgress, setActionInProgress] = useState<string | null>(null)
  const [pendingRemoveContentId, setPendingRemoveContentId] = useState<string | null>(null)

  // Fetch flagged content
  const fetchFlaggedContent = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/moderate/ai')
      if (!response.ok) throw new Error('Failed to fetch flagged content')
      const data = await response.json()
      setFlaggedContent(data.flaggedContent || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Approve content
  const approveContent = async (contentId: string) => {
    try {
      setActionInProgress(contentId)
      const response = await fetch('/api/admin/moderate/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentId,
          action: 'APPROVE',
          notes: 'Content approved by moderator',
        }),
      })

      if (!response.ok) throw new Error('Failed to approve content')

      setFlaggedContent((items) =>
        items.map((item) =>
          item.id === contentId ? { ...item, status: 'APPROVED' } : item
        )
      )
    } catch (err) {
      alert('Failed to approve content')
    } finally {
      setActionInProgress(null)
    }
  }

  // Remove content
  const removeContent = async (contentId: string) => {
    try {
      setActionInProgress(contentId)
      const response = await fetch('/api/admin/moderate/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentId,
          action: 'REMOVE',
          notes: 'Content removed by moderator',
        }),
      })

      if (!response.ok) throw new Error('Failed to remove content')

      setFlaggedContent((items) =>
        items.map((item) =>
          item.id === contentId ? { ...item, status: 'REMOVED' } : item
        )
      )
    } catch (err) {
      alert('Failed to remove content')
    } finally {
      setActionInProgress(null)
      setPendingRemoveContentId(null)
    }
  }

  // Warn author
  const warnAuthor = async (contentId: string, authorId: string) => {
    try {
      setActionInProgress(contentId)
      const response = await fetch('/api/admin/moderate/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentId,
          action: 'WARN',
          authorId,
          notes: 'Warning issued for policy violation',
        }),
      })

      if (!response.ok) throw new Error('Failed to warn author')

      setFlaggedContent((items) =>
        items.map((item) =>
          item.id === contentId ? { ...item, status: 'REVIEWED' } : item
        )
      )
    } catch (err) {
      alert('Failed to warn author')
    } finally {
      setActionInProgress(null)
    }
  }

  useEffect(() => {
    fetchFlaggedContent()
  }, [])

  const filteredContent = flaggedContent.filter((item) => {
    const matchesStatus =
      filter === 'ALL' || item.status === filter || (filter === 'PENDING' && item.status === 'PENDING')
    const matchesSeverity =
      severityFilter === 'ALL' || item.severity === severityFilter
    return matchesStatus && matchesSeverity
  })

  const severityColors = {
    LOW: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    MEDIUM: 'bg-orange-100 text-orange-800 border-orange-300',
    HIGH: 'bg-red-100 text-red-800 border-red-300',
  }

  const statusIcons = {
    PENDING: <AlertCircle className="h-5 w-5 text-yellow-600" />,
    REVIEWED: <CheckCircle className="h-5 w-5 text-blue-600" />,
    APPROVED: <CheckCircle className="h-5 w-5 text-green-600" />,
    REMOVED: <Trash2 className="h-5 w-5 text-red-600" />,
  }

  if (loading && flaggedContent.length === 0) {
    return <div className="text-center py-8">Loading flagged content...</div>
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-yellow-700 uppercase">Pending</p>
          <p className="text-2xl font-bold text-yellow-900 mt-1">
            {flaggedContent.filter((c) => c.status === 'PENDING').length}
          </p>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-orange-700 uppercase">High Severity</p>
          <p className="text-2xl font-bold text-orange-900 mt-1">
            {flaggedContent.filter((c) => c.severity === 'HIGH').length}
          </p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-green-700 uppercase">Approved</p>
          <p className="text-2xl font-bold text-green-900 mt-1">
            {flaggedContent.filter((c) => c.status === 'APPROVED').length}
          </p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-xs font-semibold text-red-700 uppercase">Removed</p>
          <p className="text-2xl font-bold text-red-900 mt-1">
            {flaggedContent.filter((c) => c.status === 'REMOVED').length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1">Status</label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="PENDING">Pending</option>
            <option value="REVIEWED">Reviewed</option>
            <option value="ALL">All</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-700 block mb-1">Severity</label>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </div>
      </div>

      {/* Content List */}
      <div className="space-y-3">
        {filteredContent.length === 0 ? (
          <div className="text-center py-12 text-gray-600">
            <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p>No flagged content matching filters</p>
          </div>
        ) : (
          filteredContent.map((item) => (
            <div
              key={item.id}
              className={`border rounded-lg p-4 transition-all cursor-pointer hover:shadow-md ${
                severityColors[item.severity]
              }`}
              onClick={() => setSelectedContent(selectedContent?.id === item.id ? null : item)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3 flex-1">
                  {item.authorImage && (
                    <img
                      src={item.authorImage}
                      alt={item.authorName}
                      className="h-10 w-10 rounded-full"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-900">
                        {item.contentType}
                      </p>
                      {statusIcons[item.status]}
                      <span className="text-xs font-semibold text-gray-600">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 font-semibold">
                      {item.authorName || 'Unknown User'}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {new Date(item.flaggedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-gray-700 mb-1">
                    {item.severity} SEVERITY
                  </p>
                  <p className="text-xs text-gray-600">{item.reason}</p>
                </div>
              </div>

              {/* Content Preview */}
              {selectedContent?.id === item.id && (
                <div className="bg-white/50 rounded p-3 mb-3 mt-3">
                  <p className="text-sm text-gray-800 line-clamp-3">{item.content}</p>
                </div>
              )}

              {/* Actions */}
              {item.status === 'PENDING' && (
                <div className="flex gap-2 pt-3 border-t">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      approveContent(item.id)
                    }}
                    disabled={actionInProgress === item.id}
                    className="flex-1 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {actionInProgress === item.id ? (
                      <Loader className="h-3 w-3 animate-spin" />
                    ) : (
                      <CheckCircle className="h-3 w-3" />
                    )}
                    Approve
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      warnAuthor(item.id, item.authorId)
                    }}
                    disabled={actionInProgress === item.id}
                    className="flex-1 px-3 py-2 bg-yellow-600 text-white text-sm font-semibold rounded hover:bg-yellow-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {actionInProgress === item.id ? (
                      <Loader className="h-3 w-3 animate-spin" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    Warn
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setPendingRemoveContentId(item.id)
                    }}
                    disabled={actionInProgress === item.id}
                    className="flex-1 px-3 py-2 bg-red-600 text-white text-sm font-semibold rounded hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {actionInProgress === item.id ? (
                      <Loader className="h-3 w-3 animate-spin" />
                    ) : (
                      <Trash2 className="h-3 w-3" />
                    )}
                    Remove
                  </button>
                </div>
              )}

              {item.moderatorNotes && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs font-semibold text-gray-700">Moderator Notes</p>
                  <p className="text-xs text-gray-600 mt-1">{item.moderatorNotes}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={pendingRemoveContentId !== null}
        onClose={() => setPendingRemoveContentId(null)}
        title="Remove content"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to remove this content?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setPendingRemoveContentId(null)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={pendingRemoveContentId !== null && actionInProgress === pendingRemoveContentId}
          >
            Cancel
          </button>
          <button
            onClick={() => pendingRemoveContentId && removeContent(pendingRemoveContentId)}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={pendingRemoveContentId !== null && actionInProgress === pendingRemoveContentId}
          >
            Remove
          </button>
        </div>
      </Modal>
    </div>
  )
}
