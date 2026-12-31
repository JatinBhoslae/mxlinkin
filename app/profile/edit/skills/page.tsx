'use client'

export const dynamic = 'force-dynamic'

// QA remediation: recognized skills, duplicate handling and persistence.
import { useEffect, useState } from 'react'
import { SKILLS } from '@/lib/profile-catalog'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import {
  Plus,
  X,
  Save,
  Star,
  Trash2,
  Users,
  Award,
  ChevronDown,
  ChevronUp,
  Search as SearchIcon
} from 'lucide-react'

interface Skill {
  id: string,
  name: string,
  endorsements: number,
  endorsed: boolean,
  endorsedBy: string[],
  isPinned: boolean
}

// QA remediation (SkillsEditPage): recognized skills, duplicate handling and persistence.
export default function SkillsEditPage() {
  const router = useRouter()
  const [skills, setSkills] = useState<Skill[]>([])

  const [newSkill, setNewSkill] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const suggestedSkills = SKILLS
  const normalize = (s: any): Skill => ({ ...s, endorsements: s._count?.endorsements || 0, endorsed: false, endorsedBy: [], isPinned: false })
  useEffect(() => { fetch('/api/profile/me').then(async r => { if (!r.ok) throw new Error('Unable to load skills'); return r.json() }).then(data => setSkills((data.skills || []).map(normalize))).catch(e => alert(e.message)) }, [])
  const handleAddSkill = async (skill: string) => {
    if (!skill.trim() || skills.some(s => s.name.toLowerCase() === skill.trim().toLowerCase())) return
    try { const res = await fetch('/api/profile/skills', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: skill }) }); const row = await res.json(); if (!res.ok) throw new Error(row.error || 'Unable to add'); setSkills(prev => [...prev, normalize(row)]); setNewSkill('') } catch (e) { alert(e instanceof Error ? e.message : 'Unable to add') }
  }
  // QA remediation (handleDeleteSkill): recognized skills, duplicate handling and persistence.
  const handleDeleteSkill = async (id: string) => {
    const res = await fetch(`/api/profile/skills/${id}`, { method: 'DELETE' }); if (res.ok) setSkills(prev => prev.filter(s => s.id !== id)); else alert('Unable to delete skill')
  }
  // QA remediation (handleRenameSkill): recognized skills, duplicate handling and persistence.
  const handleRenameSkill = async (skill: Skill) => {
    const name = prompt('Edit skill name', skill.name); if (!name?.trim()) return
    const res = await fetch(`/api/profile/skills/${skill.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }); const row = await res.json(); if (!res.ok) { alert(row.error || 'Unable to edit'); return } setSkills(prev => prev.map(s => s.id === skill.id ? { ...s, name: row.name } : s))
  }
  const handlePinSkill = (_id: string) => { alert('Pinning is not supported by the current database.'); }
  const handleSave = () => router.push('/profile')

  const pinnedSkills = skills.filter(s => s.isPinned)
  const unpinnedSkills = skills.filter(s => !s.isPinned)
  const filteredSuggested = suggestedSkills.filter(
    s => !skills.some(skill => skill.name.toLowerCase() === s.toLowerCase()) &&
      s.toLowerCase().includes(newSkill.trim().toLowerCase())
  )

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <main className="flex-1 w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Skills</h1>
              <p className="text-sm text-gray-600 mt-1">Manage and showcase your professional skills</p>
            </div>
            <button
              onClick={() => router.back()}
              className="p-2 text-gray-500 hover:bg-gray-200/60 rounded-full transition-colors cursor-pointer"
            >
              <X size={24} />
            </button>
          </div>

            {/* Add Skill Section */}
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Add a Skill</h3>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <SearchIcon size={18} className="absolute left-3 top-3 text-gray-400" />
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddSkill(newSkill)}
                      placeholder="Search for a skill or type a new one..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button
                    onClick={() => handleAddSkill(newSkill)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                  >
                    <Plus size={18} />
                    Add
                  </button>
                </div>

                {filteredSuggested.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Suggestions</p>
                    <div className="flex flex-wrap gap-2">
                      {filteredSuggested.slice(0, 6).map(skill => (
                        <button
                          key={skill}
                          onClick={() => {
                            handleAddSkill(skill)
                            setSearchQuery('')
                          }}
                          className="px-3 py-1 bg-white border border-gray-300 rounded-full text-sm text-gray-700 hover:border-blue-500 transition"
                        >
                          {skill}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Pinned Skills */}
            {pinnedSkills.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Star size={20} className="text-yellow-500" />
                  Featured Skills (Top 3)
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Your top 3 pinned skills appear first on your profile
                </p>
                <div className="space-y-2">
                  {pinnedSkills.map(skill => (
                    <div
                      key={skill.id}
                      className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 rounded-lg p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-gray-900">{skill.name}</h4>
                            <Star size={16} className="text-yellow-500 fill-yellow-500" />
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span className="flex items-center gap-1">
                              <Users size={14} />
                              {skill.endorsements} endorsements
                            </span>
                            {skill.endorsed && (
                              <span className="flex items-center gap-1 text-green-600">
                                <Award size={14} />
                                You&apos;ve endorsed this
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteSkill(skill.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Other Skills */}
            {unpinnedSkills.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">All Skills</h3>
                <div className="space-y-2">
                  {unpinnedSkills.map(skill => (
                    <div
                      key={skill.id}
                      className="border border-gray-200 rounded-lg overflow-hidden"
                    >
                      <button
                        onClick={() => setExpandedId(expandedId === skill.id ? null : skill.id)}
                        className="w-full px-4 py-3 bg-white hover:bg-gray-50 transition flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div>
                            <h4 className="font-medium text-gray-900 text-left">{skill.name}</h4>
                            <p className="text-xs text-gray-600 text-left">
                              {skill.endorsements} endorsements
                            </p>
                          </div>
                        </div>
                        {expandedId === skill.id ? (
                          <ChevronUp size={20} className="text-gray-400" />
                        ) : (
                          <ChevronDown size={20} className="text-gray-400" />
                        )}
                      </button>

                      {expandedId === skill.id && (
                        <div className="bg-gray-50 border-t border-gray-200 px-4 py-3 space-y-3">
                          <div>
                            <p className="text-xs font-medium text-gray-600 mb-2">Endorsed by:</p>
                            <p className="text-sm text-gray-700">
                              {skill.endorsedBy.join(', ')}
                            </p>
                          </div>
                          <div className="flex gap-2 pt-3 border-t border-gray-200">
                            <button
                              onClick={() => handleRenameSkill(skill)}
                              className="flex-1 px-3 py-2 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition flex items-center justify-center gap-2 text-sm"
                            >
                              <Star size={16} />
                              Edit skill
                            </button>
                            <button
                              onClick={() => handleDeleteSkill(skill.id)}
                              className="flex-1 px-3 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition flex items-center justify-center gap-2 text-sm"
                            >
                              <Trash2 size={16} />
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {skills.length === 0 && (
              <div className="text-center py-12">
                <Award size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600">No skills added yet</p>
              </div>
            )}
            {/* Save Button */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-6 py-3 bg-[#0a66c2] text-white rounded-full hover:bg-[#004182] disabled:opacity-50 flex items-center justify-center gap-2 transition font-medium cursor-pointer"
              >
                <Save size={20} />
                Done
              </button>
            </div>
          </div>
      </main>
    </div>
  )
}