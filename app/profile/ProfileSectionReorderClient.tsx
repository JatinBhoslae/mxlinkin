'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'

interface ProfileSection {
  id: string,
  name: string,
  type: string,
  order: number,
  isVisible: boolean,
  icon: string
}

export function ProfileSectionReorderClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [sections, setSections] = useState<ProfileSection[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [draggedItem, setDraggedItem] = useState<ProfileSection | null>(null)
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchSections()
  }, [session, router])

  const fetchSections = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/profile/sections')
      if (!response.ok) throw new Error('Failed to fetch sections')
      const data = await response.json()
      setSections(data)
    } catch (error) {
      console.error('Failed to fetch sections:', error)
      showToast('Failed to load profile sections', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleDragStart = (e: React.DragEvent, section: ProfileSection) => {
    setDraggedItem(section)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e: React.DragEvent, targetSection: ProfileSection) => {
    e.preventDefault()
    
    if (!draggedItem || draggedItem.id === targetSection.id) return

    const draggedIndex = sections.findIndex(s => s.id === draggedItem.id)
    const targetIndex = sections.findIndex(s => s.id === targetSection.id)

    const newSections = [...sections]
    newSections.splice(draggedIndex, 1)
    newSections.splice(targetIndex, 0, draggedItem)

    // Update order numbers
    const updatedSections = newSections.map((section, index) => ({
      ...section,
      order: index
    }))

    setSections(updatedSections)
    setDraggedItem(null)
    setHasChanges(true)
  }

  const handleDragEnd = () => {
    setDraggedItem(null)
  }

  const toggleVisibility = (sectionId: string) => {
    setSections(sections.map(section => 
      section.id === sectionId
        ? { ...section, isVisible: !section.isVisible }
        : section
    ))
    setHasChanges(true)
  }

  const saveOrder = async () => {
    try {
      setSaving(true)

      const response = await fetch('/api/profile/sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sections: sections.map((section, index) => ({
            id: section.id,
            order: index,
            isVisible: section.isVisible
          }))
        })
      })

      if (!response.ok) throw new Error('Failed to save order')

      showToast('Profile section order saved!', 'success')
      setHasChanges(false)
    } catch (error) {
      console.error('Failed to save order:', error)
      showToast('Failed to save order', 'error')
    } finally {
      setSaving(false)
    }
  }

  const resetToDefault = () => {
    fetchSections()
    setHasChanges(false)
    showToast('Order reset to default', 'success')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading sections...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">Reorder Profile Sections</h1>
          <p className="mt-2 text-gray-600">
            Drag and drop sections to customize your profile layout
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Instructions */}
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 mb-6 flex gap-3">
          <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <div className="text-sm text-blue-900">
            <p className="font-medium mb-1">How to reorder:</p>
            <ul className="list-disc list-inside space-y-1 text-blue-800">
              <li>Click and drag sections to reorder them</li>
              <li>Toggle the eye icon to show/hide sections on your profile</li>
              <li>Click "Save Order" to apply changes</li>
            </ul>
          </div>
        </div>

        {/* Sections List */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {sections.map((section) => (
            <div
              key={section.id}
              draggable
              onDragStart={(e) => handleDragStart(e, section)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, section)}
              onDragEnd={handleDragEnd}
              className={`flex items-center justify-between p-4 border-b border-gray-200 last:border-b-0 cursor-move hover:bg-gray-50 transition-colors ${
                draggedItem?.id === section.id ? 'opacity-50' : ''
              }`}
            >
              {/* Drag Handle & Info */}
              <div className="flex items-center gap-4 flex-1">
                {/* Drag Handle */}
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                </svg>

                {/* Icon */}
                <div className="text-2xl">{section.icon}</div>

                {/* Name & Type */}
                <div>
                  <p className="font-medium text-gray-900">{section.name}</p>
                  <p className="text-sm text-gray-600">{section.type}</p>
                </div>
              </div>

              {/* Visibility Toggle */}
              <button
                onClick={() => toggleVisibility(section.id)}
                className={`p-2 rounded-lg transition-colors ${
                  section.isVisible
                    ? 'text-blue-600 hover:bg-blue-50'
                    : 'text-gray-400 hover:bg-gray-100'
                }`}
                title={section.isVisible ? 'Hide section' : 'Show section'}
              >
                {section.isVisible ? (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Actions */}
        {hasChanges && (
          <div className="mt-6 flex items-center justify-between bg-amber-50 rounded-lg p-4 border border-amber-200">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <p className="text-sm font-medium text-amber-900">You have unsaved changes</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={resetToDefault}
                className="px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-white transition-colors"
              >
                Reset
              </button>
              <button
                onClick={saveOrder}
                disabled={saving}
                className="px-6 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {saving ? 'Saving...' : 'Save Order'}
              </button>
            </div>
          </div>
        )}

        {/* Preview Notice */}
        <div className="mt-6 bg-gray-50 rounded-lg p-4 border border-gray-200 text-center">
          <p className="text-sm text-gray-600">
            Want to see how your profile looks?{' '}
            <a href="/profile" className="text-blue-600 hover:text-blue-700 font-medium">
              View your profile
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
