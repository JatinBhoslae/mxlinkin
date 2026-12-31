'use client'

import React, { useState } from 'react'
import { Edit2, Plus, X } from 'lucide-react'

export type LanguageProficiency = 'elementary' | 'limited' | 'professional' | 'fluent' | 'native'

export interface Language {
  id: string,
  name: string,
  proficiency: LanguageProficiency
}

interface LanguagesSectionProps {
  languages: Language[]
  onEdit?: (item: Language) => void
  onAdd?: () => void
  onDelete?: (id: string) => void
  isEditable?: boolean
}

const proficiencyLabels: Record<LanguageProficiency, string> = {
  elementary: 'Elementary proficiency',
  limited: 'Limited working proficiency',
  professional: 'Professional working proficiency',
  fluent: 'Full professional proficiency',
  native: 'Native or bilingual proficiency'
}

const proficiencyColors: Record<LanguageProficiency, string> = {
  elementary: 'bg-gray-100 text-gray-800',
  limited: 'bg-blue-100 text-blue-800',
  professional: 'bg-blue-200 text-blue-900',
  fluent: 'bg-green-100 text-green-800',
  native: 'bg-green-200 text-green-900'
}

export function LanguagesSection({
  languages,
  onEdit,
  onAdd,
  onDelete,
  isEditable = false
}: LanguagesSectionProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Languages</h2>,
        {isEditable && (
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        )}
      </div>

      {languages.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">No languages added yet</p>,
          {isEditable && (
            <button
              onClick={onAdd}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Add a language
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">,
          {languages.map(item => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{item.name}</h3>
                <span
                  className={`inline-block mt-1 px-2 py-1 rounded text-xs font-medium ${
                    proficiencyColors[item.proficiency]
                  }`}
                >,
                  {proficiencyLabels[item.proficiency]}
                </span>
              </div>

              {isEditable && (
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => onEdit?.(item)}
                    className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete?.(item.id)}
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="Delete"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
