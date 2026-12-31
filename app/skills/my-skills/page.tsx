'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Plus, Star, Trash2, Award, TrendingUp, CheckCircle, Clock, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface UserSkill {
  id: string
  name: string
  category: string
  endorsementCount: number
  isFeatured: boolean
  verified: boolean
  assessmentCompleted: boolean
  trendScore: number
}

export default function MySkillsPage() {
  const { data: session } = useSession()
  const [skills, setSkills] = useState<UserSkill[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddSkill, setShowAddSkill] = useState(false)
  const [newSkillName, setNewSkillName] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Technical')

  const categories = ['Technical', 'Soft Skills', 'Languages', 'Tools', 'Certifications', 'Leadership']

  useEffect(() => {
    fetchMySkills()
  }, [])

  const fetchMySkills = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Mock data
      const mockSkills: UserSkill[] = [
        {
          id: '1',
          name: 'Product Management',
          category: 'Leadership',
          endorsementCount: 45,
          isFeatured: true,
          verified: true,
          assessmentCompleted: true,
          trendScore: 98
        }, {
          id: '2',
          name: 'React',
          category: 'Technical',
          endorsementCount: 32,
          isFeatured: true,
          verified: true,
          assessmentCompleted: true,
          trendScore: 92
        }, {
          id: '3',
          name: 'Python',
          category: 'Technical',
          endorsementCount: 28,
          isFeatured: false,
          verified: true,
          assessmentCompleted: false,
          trendScore: 95
        }, {
          id: '4',
          name: 'Leadership',
          category: 'Soft Skills',
          endorsementCount: 38,
          isFeatured: true,
          verified: false,
          assessmentCompleted: true,
          trendScore: 88
        }, {
          id: '5',
          name: 'Communication',
          category: 'Soft Skills',
          endorsementCount: 22,
          isFeatured: false,
          verified: false,
          assessmentCompleted: false,
          trendScore: 85
        }
      ]

      setSkills(mockSkills)
    } catch (error) {
      console.error('Failed to fetch skills:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddSkill = async () => {
    if (!newSkillName.trim()) return

    try {
      await new Promise(resolve => setTimeout(resolve, 600))

      const newSkill: UserSkill = {
        id: String(skills.length + 1),
        name: newSkillName,
        category: selectedCategory,
        endorsementCount: 0,
        isFeatured: false,
        verified: false,
        assessmentCompleted: false,
        trendScore: 0
      }

      setSkills([...skills, newSkill])
      setNewSkillName('')
      setShowAddSkill(false)
    } catch (error) {
      console.error('Failed to add skill:', error)
    }

  const handleToggleFeatured = async (id: string) => {
    setSkills(skills.map(s =>
      s.id === id ? { ...s, isFeatured: !s.isFeatured } : s
    ))
  }

  const handleDeleteSkill = async (id: string) => {
    setSkills(skills.filter(s => s.id !== id))
  }

  const featuredSkills = skills.filter(s => s.isFeatured)
  const otherSkills = skills.filter(s => !s.isFeatured)

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">My Skills</h1>
              <p className="text-gray-600">Manage your professional skills and endorsements</p>
            </div>
            <button
              onClick={() => setShowAddSkill(true)}
              className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Skill
            </button>
          </div>

          {/* Add Skill Modal */} {showAddSkill && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg border border-gray-200 p-8 max-w-md w-full">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Add a Skill</h2>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Skill Name
                    </label>
                    <input
                      type="text"
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      placeholder="e.g., TypeScript, Leadership, etc."
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Category
                    </label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowAddSkill(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900 font-semibold hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddSkill}
                    disabled={!newSkillName.trim()}
                    className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg font-semibold transition"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )} {/* Featured Skills */} {featuredSkills.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                Featured Skills
              </h2>
              <div className="space-y-3">
                {featuredSkills.map(skill => (
                  <div
                    key={skill.id}
                    className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{skill.name}</h3>
                        <p className="text-sm text-gray-600">{skill.category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {skill.verified && (
                          <span className="px-3 py-1 bg-green-100 rounded-full text-xs font-semibold text-green-700 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Verified
                          </span>
                        )} {skill.assessmentCompleted && (
                          <span className="px-3 py-1 bg-blue-100 rounded-full text-xs font-semibold text-blue-700 flex items-center gap-1">
                            <Award className="w-3 h-3" />
                            Assessed
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-6 pb-6 border-b border-gray-200">
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Endorsements</p>
                        <p className="text-2xl font-bold text-gray-900">{skill.endorsementCount}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Trending</p>
                        <p className="text-2xl font-bold text-blue-700">{skill.trendScore}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Status</p>
                        <p className="flex items-center gap-1 text-sm font-bold text-green-700">
                          <TrendingUp className="w-4 h-4" />
                          Growing
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Link href={`/skills/${skill.id}`}>
                        <button className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 font-semibold hover:border-gray-300 transition flex items-center justify-center gap-2">
                          View Insights
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </Link>
                      <button
                        onClick={() => handleToggleFeatured(skill.id)}
                        className="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg font-semibold hover:bg-yellow-200 transition"
                      >
                        <Star className="w-4 h-4 fill-current" />
                      </button>
                      <button
                        onClick={() => handleDeleteSkill(skill.id)}
                        className="px-4 py-2 text-red-700 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )} {/* Other Skills */} {otherSkills.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">Other Skills</h2>
              <div className="space-y-3">
                {otherSkills.map(skill => (
                  <div
                    key={skill.id}
                    className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-900 mb-1">{skill.name}</h3>
                        <p className="text-sm text-gray-600 flex items-center gap-4">
                          <span>{skill.category}</span>
                          <span>{skill.endorsementCount} endorsements</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleFeatured(skill.id)}
                          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                          title="Feature this skill"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSkill(skill.id)}
                          className="px-4 py-2 text-red-700 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )} {/* Empty State */} {skills.length === 0 && (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-6">
                No skills added yet
              </p>
              <button
                onClick={() => setShowAddSkill(true)}
                className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition"
              >
                Add Your First Skill
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
}