'use client'

import { useState, useCallback } from 'react'
import { GripVertical, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

export interface DraggableSection {
  id: string
  name: string
  type: string
  order: number
  isVisible: boolean
  icon: string
}

interface ProfileSectionReorderProps {
  sections: DraggableSection[]
  onSave: (sections: DraggableSection[]) => Promise<void>
  isLoading?: boolean
}

export function ProfileSectionReorder({
  sections: initialSections,
  onSave,
  isLoading = false,
}: ProfileSectionReorderProps) {
  const { showToast } = useToast()
  const [sections, setSections] = useState<DraggableSection[]>(initialSections)
  const [draggedItem, setDraggedItem] = useState<DraggableSection | null>(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const handleDragStart = useCallback((section: DraggableSection) => {
    setDraggedItem(section)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  const handleDrop = useCallback((targetSection: DraggableSection) => {
    if (!draggedItem || draggedItem.id === targetSection.id) return

    const draggedIndex = sections.findIndex((s) => s.id === draggedItem.id)
    const targetIndex = sections.findIndex((s) => s.id === targetSection.id)

    const newSections = [...sections]
    newSections.splice(draggedIndex, 1)
    newSections.splice(targetIndex, 0, draggedItem)

    // Update order numbers
    const updatedSections = newSections.map((section, index) => ({
      ...section,
      order: index,
    }))

    setSections(updatedSections)
    setDraggedItem(null)
    setHasChanges(true)
  }, [draggedItem, sections])

  const toggleVisibility = useCallback((sectionId: string) => {
    setSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? { ...section, isVisible: !section.isVisible }
          : section
      )
    )
    setHasChanges(true)
  }, [])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await onSave(sections)
      setHasChanges(false)
      showToast('Profile sections reordered successfully', 'success')
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Failed to save section order',
        'error'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setSections(initialSections)
    setHasChanges(false)
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Reorder Profile Sections</h3>
        <p className="text-sm text-gray-600">
          Drag sections to reorder them. Toggle visibility to show/hide sections on your profile.
        </p>
      </div>

      {/* Draggable Sections */}
      <div className="space-y-2 mb-6">
        {sections.map((section) => (
          <div
            key={section.id}
            draggable
            onDragStart={() => handleDragStart(section)}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(section)}
            onDragEnd={() => setDraggedItem(null)}
            className={`flex items-center justify-between p-4 rounded-lg border-2 border-gray-200 cursor-move transition-all ${
              draggedItem?.id === section.id
                ? 'bg-blue-50 border-blue-400 opacity-75'
                : 'bg-white hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-3 flex-1">
              <GripVertical className="h-5 w-5 text-gray-400 flex-shrink-0" />
              <span className="text-2xl">{section.icon}</span>
              <div className="flex-1">
                <p className="font-medium text-gray-900">{section.name}</p>
                <p className="text-xs text-gray-500">Order: {section.order + 1}</p>
              </div>
            </div>

            <button
              onClick={() => toggleVisibility(section.id)}
              className={`p-2 rounded-lg transition-colors ${
                section.isVisible
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-red-100 text-red-700 hover:bg-red-200'
              }`}
              title={section.isVisible ? 'Hide section' : 'Show section'}
            >
              {section.isVisible ? (
                <Eye className="h-4 w-4" />
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
        <p className="font-medium mb-2">💡 Visibility Legend:</p>
        <p>
          <Eye className="inline h-4 w-4 mr-1" /> Visible on your profile •{' '}
          <EyeOff className="inline h-4 w-4 mr-1" /> Hidden from your profile
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button
          onClick={handleSave}
          disabled={isSaving || isLoading || !hasChanges}
          variant="primary"
          className="flex-1"
        >
          {isSaving ? 'Saving...' : 'Save Changes'}
        </Button>
        <Button
          onClick={handleReset}
          disabled={isSaving || isLoading || !hasChanges}
          variant="outline"
          className="flex-1"
        >
          Reset
        </Button>
      </div>

      {!hasChanges && (
        <p className="text-xs text-gray-500 text-center mt-3">No changes to save</p>
      )}
    </div>
  )
}
