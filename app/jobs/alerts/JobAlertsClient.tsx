'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Trash2, Plus, CheckCircle2, Circle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

interface JobAlert {
  id: string,
  title: string,
  keywords: string[]
  location?: string
  jobType?: string,
  frequency: 'DAILY' | 'WEEKLY' | 'INSTANT',
  active: boolean,
  createdAt: string
  lastSentAt?: string
}

export function JobAlertsClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const [alerts, setAlerts] = useState<JobAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingDeleteAlertId, setPendingDeleteAlertId] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    title: '',
    keywords: '',
    location: '',
    jobType: '',
    frequency: 'WEEKLY',
    active: true
  })

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchAlerts()
  }, [session])

  const fetchAlerts = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/jobs/alerts')
      const data = await res.json()
      setAlerts(data)
    } catch (error) {
      console.error('Failed to fetch alerts:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const payload = {
      title: formData.title,
      keywords: formData.keywords
        .split(',')
        .map(k => k.trim())
        .filter(k => k),
      location: formData.location || undefined,
      jobType: formData.jobType || undefined,
      frequency: formData.frequency,
      active: formData.active
    }

    try {
      if (editingId) {
        const res = await fetch(`/api/jobs/alerts`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingId, ...payload })
        })
        if (res.ok) {
          const updated = await res.json()
          setAlerts(alerts.map(a => a.id === editingId ? updated : a))
          setEditingId(null)
        }
      } else {
        const res = await fetch('/api/jobs/alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
        if (res.ok) {
          const newAlert = await res.json()
          setAlerts([...alerts, newAlert])
        }
      }

      setFormData({
        title: '',
        keywords: '',
        location: '',
        jobType: '',
        frequency: 'WEEKLY',
        active: true
      })
    } catch (error) {
      console.error('Failed to save alert:', error)
    }
  }

  const handleEdit = (alert: JobAlert) => {
    setFormData({
      title: alert.title,
      keywords: alert.keywords.join(', '),
      location: alert.location || '',
      jobType: alert.jobType || '',
      frequency: alert.frequency,
      active: alert.active
    })
    setEditingId(alert.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch('/api/jobs/alerts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      })
      if (res.ok) {
        setAlerts(alerts.filter(a => a.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete alert:', error)
    }
  }

  const handleToggleActive = async (alert: JobAlert) => {
    try {
      const res = await fetch('/api/jobs/alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: alert.id,
          active: !alert.active
        })
      })
      if (res.ok) {
        const updated = await res.json()
        setAlerts(alerts.map(a => a.id === alert.id ? updated : a))
      }
    } catch (error) {
      console.error('Failed to toggle alert:', error)
    }
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f3f2ef]">
        <p className="text-gray-500">Redirecting to login...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">
            Job Alerts
          </h1>
          <button
            onClick={() => {
              setShowForm(!showForm)
              if (editingId) setEditingId(null)
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 text-sm font-semibold"
          >
            <Plus size={20} />
            New Alert
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-lg p-6 mb-8 border border-gray-200"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              {editingId ? 'Edit Alert' : 'Create New Alert'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alert Name *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Senior React Engineer"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Keywords * (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.keywords}
                  onChange={e => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="e.g., React, TypeScript, Next.js"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location (optional)
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., San Francisco, CA"
                    className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Job Type (optional)
                  </label>
                  <select
                    value={formData.jobType}
                    onChange={e => setFormData({ ...formData, jobType: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900"
                  >
                    <option value="">Any</option>
                    <option value="FULL_TIME">Full-time</option>
                    <option value="PART_TIME">Part-time</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="TEMPORARY">Temporary</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Frequency *
                </label>
                <select
                  value={formData.frequency}
                  onChange={e => setFormData({ ...formData, frequency: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900"
                >
                  <option value="INSTANT">Instant</option>
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={e => setFormData({ ...formData, active: e.target.checked })}
                  className="rounded"
                  id="active"
                />
                <label htmlFor="active" className="text-sm text-gray-700">
                  Active
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 text-sm font-semibold"
                >
                  {editingId ? 'Update Alert' : 'Create Alert'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingId(null)
                    setFormData({
                      title: '',
                      keywords: '',
                      location: '',
                      jobType: '',
                      frequency: 'WEEKLY',
                      active: true
                    })
                  }}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-900 rounded-full hover:bg-gray-200 text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}
        {loading ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-500">Loading alerts...</p>
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-500 mb-4">
              No job alerts yet. Create your first one to stay updated!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map(alert => (
              <div
                key={alert.id}
                className="bg-white rounded-lg border border-gray-200 p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleActive(alert)}
                        className="text-gray-400 hover:text-blue-600 transition"
                      >
                        {alert.active ? (
                          <CheckCircle2 size={24} className="text-green-600" />
                        ) : (
                          <Circle size={24} />
                        )}
                      </button>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {alert.title}
                      </h3>
                    </div>

                    <div className="mt-2 ml-9 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {alert.keywords.map(keyword => (
                          <span
                            key={keyword}
                            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        {alert.location && <span>📍 {alert.location}</span>} {alert.jobType && <span>💼 {alert.jobType}</span>}
                        <span>🔔 {alert.frequency}</span>
                        {alert.lastSentAt && (
                          <span>
                            Last sent: {new Date(alert.lastSentAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="ml-4 flex gap-2">
                    <button
                      onClick={() => handleEdit(alert)}
                      className="px-3 py-1 text-gray-600 hover:text-blue-700 text-sm rounded hover:bg-gray-100"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setPendingDeleteAlertId(alert.id)}
                      className="p-2 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={!!pendingDeleteAlertId}
        onClose={() => setPendingDeleteAlertId(null)}
        title="Delete alert?"
      >
        <p className="text-sm text-gray-600 mb-6">This job alert will be permanently removed.</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteAlertId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              if (!pendingDeleteAlertId) return
              const alertId = pendingDeleteAlertId
              setPendingDeleteAlertId(null)
              await handleDelete(alertId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Delete Alert
          </button>
        </div>
      </Modal>
    </div>
  )
}
