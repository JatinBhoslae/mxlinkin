'use client'

import { useState, useEffect } from 'react'
import { Send, Edit2, Trash2, Plus, Loader } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

interface MessageTemplate {
  id: string
  userId: string
  name: string
  subject?: string
  content: string
  category: string
  variables: string[]
  createdAt: string
}

export function MessageTemplatesUI({ recipientId }: { recipientId?: string }) {
  const [templates, setTemplates] = useState<MessageTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingDeleteTemplateId, setPendingDeleteTemplateId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    content: '',
    category: 'GENERAL',
  })

  // Fetch templates
  const fetchTemplates = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/messaging/templates')
      if (!response.ok) throw new Error('Failed to fetch templates')
      const data = await response.json()
      setTemplates(data.templates || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Create/Update template
  const saveTemplate = async () => {
    if (!formData.name || !formData.content) {
      alert('Name and content required')
      return
    }

    try {
      setLoading(true)
      const method = editingId ? 'PUT' : 'POST'
      const body = editingId
        ? { templateId: editingId, ...formData }
        : { action: 'CREATE', ...formData }

      const response = await fetch('/api/messaging/templates', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!response.ok) throw new Error('Failed to save template')

      await fetchTemplates()
      setFormData({ name: '', subject: '', content: '', category: 'GENERAL' })
      setEditingId(null)
      setIsCreating(false)
    } catch (err) {
      alert('Failed to save template')
    } finally {
      setLoading(false)
    }
  }

  // Delete template
  const deleteTemplate = async (templateId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/messaging/templates?id=${templateId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete template')

      await fetchTemplates()
    } catch (err) {
      alert('Failed to delete template')
    } finally {
      setLoading(false)
      setPendingDeleteTemplateId(null)
    }
  }

  // Use template to send
  const applyTemplate = async (template: MessageTemplate) => {
    if (!recipientId) {
      alert('Recipient required')
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/messaging/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'USE',
          name: template.name,
          recipientId,
        }),
      })

      if (!response.ok) throw new Error('Failed to send message')

      alert('Message sent!')
    } catch (err) {
      alert('Failed to send message')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [])

  if (loading && templates.length === 0) {
    return <div className="text-center py-8">Loading templates...</div>
  }

  return (
    <div className="space-y-6">
      {/* Create/Edit Form */}
      {(isCreating || editingId) && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingId ? 'Edit Template' : 'New Template'}
          </h3>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Template name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Subject (optional)"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="GENERAL">General</option>
              <option value="GREETING">Greeting</option>
              <option value="FOLLOW_UP">Follow-up</option>
              <option value="NETWORKING">Networking</option>
              <option value="JOB_INQUIRY">Job Inquiry</option>
            </select>
            <textarea
              placeholder="Message content"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={5}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <button
                onClick={saveTemplate}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Template'
                )}
              </button>
              <button
                onClick={() => {
                  setEditingId(null)
                  setIsCreating(false)
                  setFormData({ name: '', subject: '', content: '', category: 'GENERAL' })
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Button */}
      {!isCreating && !editingId && (
        <button
          onClick={() => setIsCreating(true)}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create New Template
        </button>
      )}

      {/* Templates List */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-900">Your Templates</h3>
        {templates.length === 0 ? (
          <div className="text-center py-8 text-gray-600">
            <p>No templates yet. Create one to get started.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {templates.map((template) => (
              <div
                key={template.id}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">{template.name}</p>
                    {template.subject && (
                      <p className="text-sm text-gray-600">{template.subject}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {template.category} • {new Date(template.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded font-semibold">
                    {template.category}
                  </span>
                </div>

                <p className="text-sm text-gray-700 mb-3 line-clamp-2">{template.content}</p>

                <div className="flex gap-2">
                  {recipientId && (
                    <button
                      onClick={() => applyTemplate(template)}
                      disabled={loading}
                      className="flex-1 px-3 py-2 bg-green-600 text-white text-sm rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1"
                    >
                      <Send className="h-3 w-3" />
                      Send
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingId(template.id)
                      setFormData({
                        name: template.name,
                        subject: template.subject || '',
                        content: template.content,
                        category: template.category,
                      })
                    }}
                    className="px-3 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg font-semibold hover:bg-gray-50 transition-colors flex items-center gap-1"
                  >
                    <Edit2 className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => setPendingDeleteTemplateId(template.id)}
                    disabled={loading}
                    className="px-3 py-2 border border-red-300 text-red-600 text-sm rounded-lg font-semibold hover:bg-red-50 disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={pendingDeleteTemplateId !== null}
        onClose={() => setPendingDeleteTemplateId(null)}
        title="Delete template"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to delete this template?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setPendingDeleteTemplateId(null)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={() => pendingDeleteTemplateId && deleteTemplate(pendingDeleteTemplateId)}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={loading}
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
