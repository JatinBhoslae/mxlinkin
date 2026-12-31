'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

interface MessageTemplate {
  id: string,
  name: string,
  category: 'greeting' | 'follow_up' | 'introduction' | 'closing' | 'inquiry',
  content: string,
  preview: string,
  usageCount: number,
  createdAt: string,
  isDefault: boolean,
  variables: string[]
}

const DEFAULT_TEMPLATES = [
  {
    name: 'Professional Introduction',
    category: 'introduction',
    content: 'Hi {name},\n\nI hope this message finds you well. I came across your profile and was impressed by your work in {field}. I would love to connect and potentially explore opportunities to collaborate.\n\nLooking forward to hearing from you!',
    variables: ['name', 'field']
  }, {
    name: 'Follow-up Message',
    category: 'follow_up',
    content: 'Hi {name},\n\nI wanted to follow up on our recent conversation. I believe our discussion about {topic} could lead to some great opportunities.\n\nWould you be available for a quick call next week?\n\nBest regards',
    variables: ['name', 'topic']
  }, {
    name: 'Quick Greeting',
    category: 'greeting',
    content: 'Hi {name}! 👋\n\nGreat to connect with you. Looking forward to our conversation!',
    variables: ['name']
  }
]

const normalizeTemplate = (template: any): MessageTemplate => {
  const category = ['greeting', 'follow_up', 'introduction', 'closing', 'inquiry'].includes(template.category)
    ? template.category
    : 'greeting'

  return {
    id: template.id,
    name: template.name,
    category,
    content: template.content,
    preview: template.preview || template.content?.slice(0, 100) || '',
    usageCount: template.usageCount ?? template.useCount ?? 0,
    createdAt: template.createdAt,
    isDefault: template.isDefault ?? false,
    variables: template.variables || []
  }
}

export default function MessageTemplatesPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [templates, setTemplates] = useState<MessageTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<MessageTemplate | null>(null)
  const [pendingDeleteTemplateId, setPendingDeleteTemplateId] = useState<string | null>(null)
  const [filterCategory, setFilterCategory] = useState<string>('all')

  const [formData, setFormData] = useState<{
    name: string,
    category: 'greeting' | 'follow_up' | 'introduction' | 'closing' | 'inquiry',
    content: string
  }>({
    name: '',
    category: 'greeting',
    content: ''
  })

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    fetchTemplates()
  }, [session, router])

  const fetchTemplates = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/messaging/templates')
      if (!response.ok) throw new Error('Failed to fetch templates')
      const data = await response.json()
      const rawTemplates = data.templates || data
      const normalized = Array.isArray(rawTemplates)
        ? rawTemplates.map(normalizeTemplate)
        : []
      setTemplates(normalized)
    } catch (error) {
      console.error('Failed to fetch templates:', error)
      showToast('Failed to load templates', 'error')
    } finally {
      setLoading(false)
    }
  }
  const createTemplate = async () => {
    if (!formData.name.trim() || !formData.content.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }

    try {
      const response = await fetch('/api/messaging/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error('Failed to create template')
      const payload = await response.json()
      const newTemplate = normalizeTemplate(payload.template || payload)

      setTemplates([...templates, newTemplate])
      setFormData({ name: '', category: 'greeting', content: '' })
      setShowCreateModal(false)
      showToast('Template created successfully', 'success')
    } catch (error) {
      console.error('Failed to create template:', error)
      showToast('Failed to create template', 'error')
    }
  }

  const updateTemplate = async () => {
    if (!selectedTemplate || !formData.name.trim() || !formData.content.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }

    try {
      const response = await fetch(`/api/messaging/templates/${selectedTemplate.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error('Failed to update template')
      const updatedTemplate = normalizeTemplate(await response.json())

      setTemplates(templates.map(t => t.id === selectedTemplate.id ? updatedTemplate : t))
      setSelectedTemplate(null)
      setShowEditModal(false)
      setFormData({ name: '', category: 'greeting', content: '' })
      showToast('Template updated successfully', 'success')
    } catch (error) {
      console.error('Failed to update template:', error)
      showToast('Failed to update template', 'error')
    }
  }

  const deleteTemplate = async (templateId: string) => {
    try {
      const response = await fetch(`/api/messaging/templates/${templateId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete template')

      setTemplates(templates.filter(t => t.id !== templateId))
      showToast('Template deleted successfully', 'success')
    } catch (error) {
      console.error('Failed to delete template:', error)
      showToast('Failed to delete template', 'error')
    }
  }

  const applyTemplate = (template: MessageTemplate) => {
    // Check if any variables need to be filled
    const variables = extractVariables(template.content)
    if (variables.length > 0) {
      // Show variable fill modal
      alert(`This template has variables: ${variables.join(', ')}`)
      // TODO: Show variable input modal
    }
    
    // Copy to clipboard
    navigator.clipboard.writeText(template.content)
    setTemplates((prev) =>
      prev.map((t) =>
        t.id === template.id ? { ...t, usageCount: t.usageCount + 1 } : t
      )
    )
    showToast('Template copied to clipboard', 'success')
  }

  const extractVariables = (content: string) => {
    const regex = /\{(\w+)\}/g
    const matches = content.match(regex) || []
    return matches.map(m => m.slice(1, -1))
  }

  const openEditModal = (template: MessageTemplate) => {
    setSelectedTemplate(template)
    setFormData({
      name: template.name,
      category: template.category,
      content: template.content
    })
    setShowEditModal(true)
  }

  const filteredTemplates = filterCategory === 'all'
    ? templates
    : templates.filter(t => t.category === filterCategory)

  const categoryLabels = {
    greeting: 'Greeting',
    follow_up: 'Follow-up',
    introduction: 'Introduction',
    closing: 'Closing',
    inquiry: 'Inquiry'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Message Templates</h1>
              <p className="mt-1 text-gray-600">Save and reuse your favorite messages</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              + Create Template
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading templates...</p>
          </div>
        ) : (
          <>
            {/* Category Filter */}
            <div className="mb-6 flex gap-2 flex-wrap">
              <button
                onClick={() => setFilterCategory('all')}
                className={`px-4 py-2 rounded-full transition-colors ${
                  filterCategory === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:border-gray-400'
                }`}
              >
                All
              </button>
              {Object.entries(categoryLabels).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilterCategory(key)}
                  className={`px-4 py-2 rounded-full transition-colors ${
                    filterCategory === key
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Templates Grid */}
            {filteredTemplates.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
                <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2h-3l-4 4z" />
                </svg>
                <p className="text-gray-600">No templates in this category yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTemplates.map((template) => (
                  <div key={template.id} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{template.name}</h3>
                        <p className="text-sm text-gray-500">
                          {categoryLabels[template.category as keyof typeof categoryLabels]}
                        </p>
                      </div>
                      {template.isDefault && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">Default</span>
                      )}
                    </div>

                    <p className="text-gray-600 text-sm mb-4 line-clamp-3 whitespace-pre-wrap">
                      {template.content}
                    </p>

                    <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                      <span>Used {template.usageCount} times</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => applyTemplate(template)}
                        className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                      >
                        Use
                      </button>
                      <button
                        onClick={() => openEditModal(template)}
                        className="flex-1 px-3 py-2 bg-gray-100 text-gray-900 text-sm rounded hover:bg-gray-200 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setPendingDeleteTemplateId(template.id)}
                        className="px-3 py-2 bg-red-50 text-red-600 text-sm rounded hover:bg-red-100 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold">
                {showEditModal ? 'Edit Template' : 'Create New Template'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                  setSelectedTemplate(null)
                  setFormData({ name: '', category: 'greeting', content: '' })
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Template Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Professional Introduction"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as 'greeting' | 'follow_up' | 'introduction' | 'closing' | 'inquiry' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(categoryLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Message Content
                </label>
                <p className="text-xs text-gray-600 mb-2">
                  Use {'{variable}'} for placeholders (e.g., {'{name}'}, {'{company}'})
                </p>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Enter your message template..."
                  rows={8}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
              </div>

              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-900">
                  <strong>Pro Tip:</strong> Use variables like {'{name}'}, {'{company}'}, {'{position}'} to create flexible templates. When you use the template, you can fill in these variables.
                </p>
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                  setSelectedTemplate(null)
                  setFormData({ name: '', category: 'greeting', content: '' })
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={showEditModal ? updateTemplate : createTemplate}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                {showEditModal ? 'Update Template' : 'Create Template'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={!!pendingDeleteTemplateId}
        onClose={() => setPendingDeleteTemplateId(null)}
        title="Delete template?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This template will be permanently removed.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteTemplateId(null)}
            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              if (!pendingDeleteTemplateId) return
              const templateId = pendingDeleteTemplateId
              setPendingDeleteTemplateId(null)
              await deleteTemplate(templateId)
            }}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
