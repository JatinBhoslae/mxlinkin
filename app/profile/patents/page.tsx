'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { Modal } from '@/components/ui/Modal'

interface Patent {
  id: string,
  title: string,
  patentOffice: string,
  patentNumber: string,
  issueDate: string
  applicationNumber?: string
  description?: string
  url?: string
  inventors?: string,
  status: 'pending' | 'issued'
}

const patentStatuses = [
  { value: 'pending', label: 'Patent Pending' },
  { value: 'issued', label: 'Patent Issued' }
]

export default function PatentsPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [patents, setPatents] = useState<Patent[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingDeletePatentId, setPendingDeletePatentId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    patentOffice: '',
    patentNumber: '',
    issueDate: '',
    applicationNumber: '',
    description: '',
    url: '',
    inventors: '',
    status: 'issued' as Patent['status']
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchPatents()
  }, [session, router])

  const fetchPatents = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/profile/patents')
      if (!response.ok) throw new Error('Failed to fetch patents')
      const data = await response.json()
      setPatents(data)
    } catch (error) {
      console.error('Failed to fetch patents:', error)
      showToast('Failed to load patents', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.title.trim() || !formData.patentOffice.trim() || !formData.patentNumber.trim()) {
      showToast('Please fill in all required fields', 'error')
      return
    }

    try {
      setSubmitting(true)

      const url = editingId
        ? `/api/profile/patents/${editingId}`
        : '/api/profile/patents'
      
      const method = editingId ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error('Failed to save patent')

      showToast(editingId ? 'Patent updated!' : 'Patent added!', 'success')
      resetForm()
      fetchPatents()
    } catch (error) {
      console.error('Failed to save patent:', error)
      showToast('Failed to save patent', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (patent: Patent) => {
    setFormData({
      title: patent.title,
      patentOffice: patent.patentOffice,
      patentNumber: patent.patentNumber,
      issueDate: patent.issueDate,
      applicationNumber: patent.applicationNumber || '',
      description: patent.description || '',
      url: patent.url || '',
      inventors: patent.inventors || '',
      status: patent.status
    })
    setEditingId(patent.id)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/profile/patents/${id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete patent')

      showToast('Patent deleted', 'success')
      fetchPatents()
    } catch (error) {
      console.error('Failed to delete patent:', error)
      showToast('Failed to delete patent', 'error')
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      patentOffice: '',
      patentNumber: '',
      issueDate: '',
      applicationNumber: '',
      description: '',
      url: '',
      inventors: '',
      status: 'issued'
    })
    setShowAddForm(false)
    setEditingId(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading patents...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Patents</h1>
              <p className="mt-2 text-gray-600">Add your patents and intellectual property</p>
            </div>
            {!showAddForm && (
              <button
                onClick={() => setShowAddForm(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                + Add Patent
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {showAddForm && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {editingId ? 'Edit Patent' : 'Add Patent'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Patent Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Method and System for Distributed Data Processing"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Patent Office *</label>
                  <input
                    type="text"
                    value={formData.patentOffice}
                    onChange={(e) => setFormData({ ...formData, patentOffice: e.target.value })}
                    placeholder="e.g., USPTO, EPO, JPO"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Patent Number *</label>
                  <input
                    type="text"
                    value={formData.patentNumber}
                    onChange={(e) => setFormData({ ...formData, patentNumber: e.target.value })}
                    placeholder="e.g., US 10,123,456 B2"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Issue Date</label>
                  <input
                    type="date"
                    value={formData.issueDate}
                    onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as Patent['status'] })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {patentStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Application Number</label>
                <input
                  type="text"
                  value={formData.applicationNumber}
                  onChange={(e) => setFormData({ ...formData, applicationNumber: e.target.value })}
                  placeholder="e.g., 16/123,456"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Inventors</label>
                <input
                  type="text"
                  value={formData.inventors}
                  onChange={(e) => setFormData({ ...formData, inventors: e.target.value })}
                  placeholder="e.g., John Doe, Jane Smith"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Separate multiple inventors with commas</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the patent and its applications..."
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Patent URL</label>
                <input
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://patents.google.com/patent/..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update' : 'Add'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {patents.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No patents added yet</h3>
            <p className="text-gray-600 mb-6">Showcase your patented inventions and intellectual property</p>
            {!showAddForm && (
              <button
                onClick={() => setShowAddForm(true)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Add Your First Patent
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200">
            {patents.map((patent) => (
              <div key={patent.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{patent.title}</h3>
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                        patent.status === 'issued' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {patentStatuses.find(s => s.value === patent.status)?.label}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-1">
                      {patent.patentOffice} • {patent.patentNumber}
                    </p>
                    {patent.issueDate && (
                      <p className="text-sm text-gray-600 mb-2">
                        Issued: {new Date(patent.issueDate).toLocaleDateString('en-US', { 
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric' 
                        })}
                      </p>
                    )}
                    {patent.applicationNumber && (
                      <p className="text-sm text-gray-600 mb-2">
                        Application Number: {patent.applicationNumber}
                      </p>
                    )}
                    {patent.inventors && (
                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Inventors:</span> {patent.inventors}
                      </p>
                    )}
                    {patent.description && (
                      <p className="text-sm text-gray-700 mb-3 mt-2">{patent.description}</p>
                    )}
                    {patent.url && (
                      <a
                        href={patent.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1"
                      >
                        View patent
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </a>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(patent)}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setPendingDeletePatentId(patent.id)}
                      className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={!!pendingDeletePatentId}
        onClose={() => setPendingDeletePatentId(null)}
        title="Delete patent?"
      >
        <p className="text-sm text-gray-600 mb-6">This patent entry will be removed.</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeletePatentId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              if (!pendingDeletePatentId) return
              const patentId = pendingDeletePatentId
              setPendingDeletePatentId(null)
              await handleDelete(patentId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
