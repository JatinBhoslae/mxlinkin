'use client'
// QA remediation: recognized language names and persistence.
import { LANGUAGES } from '@/lib/profile-catalog'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { Modal } from '@/components/ui/Modal'

interface Language {
  id: string,
  language: string,
  proficiency: 'ELEMENTARY' | 'LIMITED_WORKING' | 'PROFESSIONAL_WORKING' | 'FULL_PROFESSIONAL' | 'NATIVE_BILINGUAL'
}

const proficiencyLevels = [
  { value: 'ELEMENTARY', label: 'Elementary' },
  { value: 'LIMITED_WORKING', label: 'Limited Working' },
  { value: 'PROFESSIONAL_WORKING', label: 'Professional Working' },
  { value: 'FULL_PROFESSIONAL', label: 'Full Professional' },
  { value: 'NATIVE_BILINGUAL', label: 'Native or Bilingual' }
]

// QA remediation (LanguagesPage): recognized language names and persistence.
export default function LanguagesPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [languages, setLanguages] = useState<Language[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingDeleteLanguageId, setPendingDeleteLanguageId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    language: '',
    proficiency: 'PROFESSIONAL_WORKING' as Language['proficiency']
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchLanguages()
  }, [session, router])

  const fetchLanguages = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/profile/languages')
      if (!response.ok) throw new Error('Failed to fetch languages')
      const data = await response.json()
      setLanguages(data)
    } catch (error) {
      console.error('Failed to fetch languages:', error)
      showToast('Failed to load languages', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.language.trim()) {
      showToast('Please enter a language', 'error')
      return
    }

    try {
      setSubmitting(true)

      const url = editingId
        ? `/api/profile/languages/${editingId}`
        : '/api/profile/languages'
      
      const method = editingId ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error('Failed to save language')

      showToast(editingId ? 'Language updated!' : 'Language added!', 'success')
      setFormData({ language: '', proficiency: 'PROFESSIONAL_WORKING' })
      setShowAddForm(false)
      setEditingId(null)
      fetchLanguages()
    } catch (error) {
      console.error('Failed to save language:', error)
      showToast('Failed to save language', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (language: Language) => {
    setFormData({
      language: language.language,
      proficiency: language.proficiency
    })
    setEditingId(language.id)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/profile/languages/${id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete language')

      showToast('Language deleted', 'success')
      fetchLanguages()
    } catch (error) {
      console.error('Failed to delete language:', error)
      showToast('Failed to delete language', 'error')
    }
  }

  const cancelEdit = () => {
    setFormData({ language: '', proficiency: 'PROFESSIONAL_WORKING' })
    setShowAddForm(false)
    setEditingId(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading languages...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Languages</h1>
              <p className="mt-2 text-gray-600">Add languages you speak</p>
            </div>
            {!showAddForm && (
              <button
                onClick={() => setShowAddForm(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                + Add Language
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Add/Edit Form */}
        {showAddForm && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {editingId ? 'Edit Language' : 'Add Language'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Language *
                </label>
                <input
                  type="text"
                  value={formData.language} list="known-language-options"
                  onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                  placeholder="e.g., English, Spanish, Mandarin"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <datalist id="known-language-options">{LANGUAGES.map(language => <option key={language} value={language} />)}</datalist>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Proficiency *
                </label>
                <select
                  value={formData.proficiency}
                  onChange={(e) => setFormData({ ...formData, proficiency: e.target.value as Language['proficiency'] })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {proficiencyLevels.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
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
                  onClick={cancelEdit}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Languages List */}
        {languages.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No languages added yet</h3>
            <p className="text-gray-600 mb-6">Add languages to showcase your multilingual skills</p>
            {!showAddForm && (
              <button
                onClick={() => setShowAddForm(true)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Add Your First Language
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200">
            {languages.map((language) => (
              <div key={language.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{language.language}</h3>
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                        {proficiencyLevels.find(p => p.value === language.proficiency)?.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(language)}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setPendingDeleteLanguageId(language.id)}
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
        isOpen={!!pendingDeleteLanguageId}
        onClose={() => setPendingDeleteLanguageId(null)}
        title="Delete language?"
      >
        <p className="text-sm text-gray-600 mb-6">This language entry will be removed.</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteLanguageId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              if (!pendingDeleteLanguageId) return
              const languageId = pendingDeleteLanguageId
              setPendingDeleteLanguageId(null)
              await handleDelete(languageId)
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
