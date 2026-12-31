'use client'

import React, { useState } from 'react'
import { Plus, X, TrendingUp, CheckCircle2 } from 'lucide-react'
import { getTopSkills, formatSkillEndorsements } from '@/lib/profile-utils'

interface SkillsSectionProps {
  skills?: any[]
  isOwnProfile?: boolean
  onAddSkill?: (skill: string) => void
  onRemoveSkill?: (skillId: string) => void
  onEndorseSkill?: (skillId: string) => void
  endorse?: boolean
}

export default function SkillsSection({
  skills = [],
  isOwnProfile = false,
  onAddSkill,
  onRemoveSkill,
  onEndorseSkill,
  endorse = false
}: SkillsSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSkill, setNewSkill] = useState('')
  const [endorsingSkills, setEndorsingSkills] = useState<string[]>([])

  const topSkills = getTopSkills(skills, 10)
  const formattedSkills = formatSkillEndorsements(skills)

  const handleAddSkill = () => {
    if (newSkill.trim() && onAddSkill) {
      onAddSkill(newSkill.trim())
      setNewSkill('')
      setShowAddForm(false)
      }
    }

  const handleEndorseSkill = (skillId: string) => {
    if (onEndorseSkill) {
      onEndorseSkill(skillId)
      setEndorsingSkills(prev => [...prev, skillId])
      setTimeout(() => {
        setEndorsingSkills(prev => prev.filter(id => id !== skillId))
      }, 1000)
      }
    }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="text-blue-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Skills</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
            {skills.length}
          </span>
        </div>
        {isOwnProfile && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            <Plus size={18} />
            Add Skill
          </button>
        )}
      </div>

      {/* Add Skill Form */}
      {showAddForm && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Add a new skill
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={e => setNewSkill(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && handleAddSkill()}
              placeholder="e.g., React, Python, Project Management"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={handleAddSkill}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
            >
              Add
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Skills Grid */}
      {formattedSkills.length > 0 ? (
        <div className="space-y-3">
          {topSkills.map(skill => (
            <div
              key={skill.skillId}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
            >
              {/* Skill Info */}
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{skill.skillName}</h3>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <span className="text-sm text-gray-600">
                    {skill.endorsementCount} endorsement{skill.endorsementCount !== 1 ? 's' : ''}
                  </span>
                  {skill.recentlyEndorsedBy && skill.recentlyEndorsedBy.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-600">Endorsed by:</span>
                      <span className="text-xs font-medium text-blue-600">
                        {skill.recentlyEndorsedBy.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Endorsement Progress */}
              <div className="flex items-center gap-3">
                {skill.endorsementCount > 0 && (
                  <div className="flex items-center gap-1">
                    <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all"
                        style={{
                          width: `${Math.min(100, (skill.endorsementCount / 5) * 100)}%`
                        }}
                      />
                    </div>
                  </div>
                )}
                {/* Actions */}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {endorse && !isOwnProfile && onEndorseSkill && (
                    <button
                      onClick={() => handleEndorseSkill(skill.skillId)}
                      disabled={endorsingSkills.includes(skill.skillId)}
                      className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                        endorsingSkills.includes(skill.skillId)
                          ? 'bg-green-100 text-green-700'
                          : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                      }`}
                    >
                      {endorsingSkills.includes(skill.skillId) ? (
                        <>
                          <CheckCircle2 size={14} className="inline mr-1" />
                          Endorsed
                        </>
                      ) : (
                        'Endorse'
                      )}
                    </button>
                  )}
                  {isOwnProfile && onRemoveSkill && (
                    <button
                      onClick={() => onRemoveSkill(skill.skillId)}
                      className="p-1 text-gray-500 hover:text-red-600 rounded hover:bg-red-50"
                      title="Remove skill"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <TrendingUp className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">No skills added yet</p>
          {isOwnProfile && (
            <button
              onClick={() => setShowAddForm(true)}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Add your first skill
            </button>
          )}
        </div>
      )}
      
      {/* Endorsement Info */}
      {!isOwnProfile && formattedSkills.length > 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-900">
            Endorsing skills helps others know about your expertise. You can endorse up to 3 skills per day.
          </p>
        </div>
      )}
    </div>
  )
}