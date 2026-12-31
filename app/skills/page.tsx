'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Search, TrendingUp, Users, BookOpen, Award, Filter, Star, Zap } from 'lucide-react'
import Link from 'next/link'

interface SkillCard {
  id: string
  name: string
  category: string
  endorsementCount: number
  peopleEndorsing: number
  trendScore: number
  inDemand: boolean
  salaryImpact: number
  description: string
}

export default function SkillsExplorerPage() {
  const { data: session } = useSession()
  const [skills, setSkills] = useState<SkillCard[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState<'trending' | 'demand' | 'popular'>('trending')

  const categories = [
    'all',
    'Technical',
    'Soft Skills',
    'Languages',
    'Tools',
    'Certifications',
    'Leadership'
  ]

  useEffect(() => {
    fetchSkills()
  }, [])

  const fetchSkills = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Mock data - would come from API
      const mockSkills: SkillCard[] = [
        {
          id: '1',
          name: 'Product Management',
          category: 'Leadership',
          endorsementCount: 12450,
          peopleEndorsing: 8932,
          trendScore: 98,
          inDemand: true,
          salaryImpact: 45000,
          description: 'Strategic product planning, roadmapping, and cross-functional leadership'
        }, {
          id: '2',
          name: 'Python',
          category: 'Technical',
          endorsementCount: 28500,
          peopleEndorsing: 19200,
          trendScore: 95,
          inDemand: true,
          salaryImpact: 52000,
          description: 'Python programming language for backend and data applications'
        }, {
          id: '3',
          name: 'React',
          category: 'Technical',
          endorsementCount: 24300,
          peopleEndorsing: 16800,
          trendScore: 92,
          inDemand: true,
          salaryImpact: 48000,
          description: 'JavaScript library for building user interfaces'
        }, {
          id: '4',
          name: 'Leadership',
          category: 'Soft Skills',
          endorsementCount: 15600,
          peopleEndorsing: 11200,
          trendScore: 88,
          inDemand: true,
          salaryImpact: 38000,
          description: 'Team management and organizational leadership skills'
        }, {
          id: '5',
          name: 'Machine Learning',
          category: 'Technical',
          endorsementCount: 11200,
          peopleEndorsing: 7900,
          trendScore: 96,
          inDemand: true,
          salaryImpact: 65000,
          description: 'AI/ML algorithms, model training, and deployment'
        }, {
          id: '6',
          name: 'Communication',
          category: 'Soft Skills',
          endorsementCount: 18900,
          peopleEndorsing: 13200,
          trendScore: 85,
          inDemand: true,
          salaryImpact: 22000,
          description: 'Effective written and verbal communication'
        }, {
          id: '7',
          name: 'Data Analysis',
          category: 'Technical',
          endorsementCount: 19800,
          peopleEndorsing: 14100,
          trendScore: 91,
          inDemand: true,
          salaryImpact: 50000,
          description: 'Data interpretation, SQL, and analytics tools'
        }, {
          id: '8',
          name: 'Project Management',
          category: 'Leadership',
          endorsementCount: 13400,
          peopleEndorsing: 9600,
          trendScore: 87,
          inDemand: true,
          salaryImpact: 35000,
          description: 'Planning, execution, and delivery of projects'
        },
        {
          id: '9',
          name: 'UX Design',
          category: 'Technical',
          endorsementCount: 8900,
          peopleEndorsing: 6200,
          trendScore: 89,
          inDemand: true,
          salaryImpact: 44000,
          description: 'User experience design and research'
        },
        {
          id: '10',
          name: 'Cloud Computing',
          category: 'Technical',
          endorsementCount: 16700,
          peopleEndorsing: 11800,
          trendScore: 94,
          inDemand: true,
          salaryImpact: 55000,
          description: 'AWS, Azure, and GCP cloud platforms'
        }
      ]

      setSkills(mockSkills)
    } catch (error) {
      console.error('Failed to fetch skills:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredAndSorted = useMemo(() => {
    let filtered = skills

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(s => s.category === selectedCategory)
    }

    // Sort
    const sorted = [...filtered]
    if (sortBy === 'trending') {
      sorted.sort((a, b) => b.trendScore - a.trendScore)
    } else if (sortBy === 'demand') {
      sorted.sort((a, b) => b.salaryImpact - a.salaryImpact)
    } else {
      sorted.sort((a, b) => b.endorsementCount - a.endorsementCount)
    }

    return sorted
  }, [skills, searchTerm, selectedCategory, sortBy])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-2/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full mb-3"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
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
          <div className="mb-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Skills Explorer</h1>
                <p className="text-gray-600">Discover in-demand skills and grow your expertise</p>
              </div>
              <Link href="/skills/my-skills">
                <button className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition">
                  My Skills
                </button>
              </Link>
            </div>
          </div>

          {/* Search Bar */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 mb-8">
            <div className="flex items-center gap-3">
              <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search skills, topics, or certifications..."
                className="flex-1 bg-transparent text-gray-900 placeholder-gray-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Filters & Sort */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex gap-2 flex-wrap">
              <Filter className="w-5 h-5 text-gray-600 self-center flex-shrink-0" />
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full font-semibold text-sm transition ${
                    selectedCategory === cat
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>

            <div className="ml-auto flex gap-2">
              {(['trending', 'demand', 'popular'] as const).map(sort => (
                <button
                  key={sort}
                  onClick={() => setSortBy(sort)}
                  className={`px-4 py-2 rounded-full font-semibold text-sm transition ${
                    sortBy === sort
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {sort === 'trending' && 'Trending'} {sort === 'demand' && 'In-Demand'} {sort === 'popular' && 'Popular'}
                </button>
              ))}
            </div>
          </div>

          {/* Skills Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {filteredAndSorted.length === 0 ? (
              <div className="col-span-full bg-white rounded-lg border border-gray-200 p-12 text-center">
                <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium">No skills found</p>
              </div>
            ) : (
              filteredAndSorted.map(skill => (
                <Link key={skill.id} href={`/skills/${skill.id}`}>
                  <div className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 hover:shadow-lg transition cursor-pointer h-full">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{skill.name}</h3>
                        <p className="text-sm text-gray-600">{skill.category}</p>
                      </div>
                      {skill.inDemand && (
                        <span className="px-3 py-1 bg-green-100 rounded-full text-xs font-semibold text-green-700 flex-shrink-0 ml-2">
                          In Demand
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-600 mb-6 line-clamp-2">{skill.description}</p>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 mb-6 pb-6 border-b border-gray-200">
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Endorsements</p>
                        <p className="text-lg font-bold text-gray-900">
                          {(skill.endorsementCount / 1000).toFixed(1)}K
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Trending</p>
                        <p className="text-lg font-bold text-blue-700">
                          {skill.trendScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600 mb-1">Salary +</p>
                        <p className="text-lg font-bold text-green-700">
                          ${(skill.salaryImpact / 1000).toFixed(0)}K
                        </p>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Users className="w-4 h-4" />
                        <span>{(skill.peopleEndorsing / 1000).toFixed(1)}K endorsers</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <TrendingUp className="w-4 h-4" />
                        <span>Growing</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <div className="flex items-start gap-4">
              <Zap className="w-6 h-6 text-blue-700 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-2">Master In-Demand Skills</h3>
                <p className="text-sm text-blue-800">
                  Add skills to your profile and get endorsements from your network. Skills with high endorsements improve your visibility in recruiter searches.
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
