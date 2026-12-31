'use client'

import { useState, useEffect } from 'react'
import { Plus, ThumbsUp, X } from 'lucide-react'

interface Skill {
  id: string
  name: string
  endorsements: number
  isEndorsed: boolean
}

export function SkillsSection({ userId }: { userId: string }) {
  const [skills, setSkills] = useState<Skill[]>([])
  const [showAddSkill, setShowAddSkill] = useState(false)
  const [newSkill, setNewSkill] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSkills()
  }, [userId])

  const fetchSkills = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/users/${userId}/skills`)
      const data = await response.json()
      setSkills(data.skills || [])
    } catch (error) {
      console.error('Failed to fetch skills:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddSkill = async () => {
    if (!newSkill.trim()) return

    try {
      const response = await fetch(`/api/users/${userId}/skills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newSkill }),
      })

      if (response.ok) {
        const data = await response.json()
        setSkills([...skills, data.skill])
        setNewSkill('')
        setShowAddSkill(false)
      }
    } catch (error) {
      console.error('Failed to add skill:', error)
    }
  }

  const handleEndorse = async (skillId: string) => {
    try {
      const response = await fetch(`/api/skills/${skillId}/endorse`, {
        method: 'POST',
      })

      if (response.ok) {
        setSkills(
          skills.map((s) =>
            s.id === skillId
              ? {
                  ...s,
                  endorsements: s.isEndorsed ? s.endorsements - 1 : s.endorsements + 1,
                  isEndorsed: !s.isEndorsed,
                }
              : s
          )
        )
      }
    } catch (error) {
      console.error('Failed to endorse skill:', error)
    }
  }

  const handleRemoveSkill = async (skillId: string) => {
    try {
      const response = await fetch(`/api/skills/${skillId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setSkills(skills.filter((s) => s.id !== skillId))
      }
    } catch (error) {
      console.error('Failed to remove skill:', error)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="h-6 bg-gray-200 rounded w-1/4 mb-4 animate-pulse"></div>
        <div className="flex flex-wrap gap-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 bg-gray-200 rounded w-32 animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">Skills</h2>
        <button
          onClick={() => setShowAddSkill(!showAddSkill)}
          className="p-2 text-blue-600 hover:bg-blue-50 rounded-full"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {showAddSkill && (
        <div className="mb-4 flex gap-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Enter skill name"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
          />
          <button
            onClick={handleAddSkill}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Add
          </button>
          <button
            onClick={() => setShowAddSkill(false)}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Cancel
          </button>
        </div>
      )}

      {skills.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No skills added yet</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="group relative bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="font-medium text-gray-900">{skill.name}</span>
                <button
                  onClick={() => handleEndorse(skill.id)}
                  className={`flex items-center gap-1 text-sm ${
                    skill.isEndorsed ? 'text-blue-600' : 'text-gray-600'
                  }`}
                >
                  <ThumbsUp
                    className={`w-4 h-4 ${skill.isEndorsed ? 'fill-blue-600' : ''}`}
                  />
                  <span>{skill.endorsements}</span>
                </button>
                <button
                  onClick={() => handleRemoveSkill(skill.id)}
                  className="opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
