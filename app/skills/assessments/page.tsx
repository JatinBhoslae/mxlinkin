'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { 
  Award, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Play,
  Star,
  Trophy,
  Target,
  BookOpen,
  TrendingUp
} from 'lucide-react'

interface SkillAssessment {
  id: string
  skillName: string
  category: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  duration: number
  questions: number
  passingScore: number
  status: 'not-started' | 'in-progress' | 'passed' | 'failed'
  score?: number
  completedDate?: string
  badge?: string
  percentile?: number
}

export default function SkillAssessmentsPage() {
  const router = useRouter()
  const [assessments, setAssessments] = useState<SkillAssessment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'not-started' | 'passed' | 'failed'>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  useEffect(() => {
    fetchAssessments()
  }, [])

  const fetchAssessments = async () => {
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setAssessments([
      {
        id: '1',
        skillName: 'JavaScript',
        category: 'Programming',
        difficulty: 'intermediate',
        duration: 15,
        questions: 15,
        passingScore: 70,
        status: 'passed',
        score: 92,
        completedDate: '2026-01-15',
        badge: 'Expert',
        percentile: 85
    }, {
          id: '2',
        skillName: 'React',
        category: 'Frontend Development',
        difficulty: 'advanced',
        duration: 20,
        questions: 20,
        passingScore: 70,
        status: 'passed',
        score: 88,
        completedDate: '2026-01-20',
        badge: 'Expert',
        percentile: 78
    }, {
          id: '3',
        skillName: 'Node.js',
        category: 'Backend Development',
        difficulty: 'intermediate',
        duration: 15,
        questions: 15,
        passingScore: 70,
        status: 'passed',
        score: 85,
        completedDate: '2026-01-22',
        badge: 'Expert',
        percentile: 72 }, {
          id: '4',
        skillName: 'Python',
        category: 'Programming',
        difficulty: 'intermediate',
        duration: 15,
        questions: 15,
        passingScore: 70,
        status: 'failed',
        score: 65,
        completedDate: '2026-01-18'
      }, {
          id: '5',
        skillName: 'SQL',
        category: 'Database',
        difficulty: 'beginner',
        duration: 10,
        questions: 10,
        passingScore: 70,
        status: 'in-progress'
      }, {
          id: '6',
        skillName: 'TypeScript',
        category: 'Programming',
        difficulty: 'advanced',
        duration: 20,
        questions: 20,
        passingScore: 70,
        status: 'not-started'
      }, {
          id: '7',
        skillName: 'Docker',
        category: 'DevOps',
        difficulty: 'intermediate',
        duration: 15,
        questions: 15,
        passingScore: 70,
        status: 'not-started'
      }, {
          id: '8',
        skillName: 'AWS',
        category: 'Cloud Computing',
        difficulty: 'advanced',
        duration: 25,
        questions: 25,
        passingScore: 70,
        status: 'not-started'
      }, {
          id: '9',
        skillName: 'Git',
        category: 'Version Control',
        difficulty: 'beginner',
        duration: 10,
        questions: 10,
        passingScore: 70,
        status: 'not-started'
      }
    ])

    setLoading(false)
  }

  const categories = [
    'all',
    'Programming',
    'Frontend Development',
    'Backend Development',
    'Database',
    'DevOps',
    'Cloud Computing',
    'Version Control'
  ]

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return 'bg-green-100 text-green-700'
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-700'
      case 'advanced':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getStatusBadge = (assessment: SkillAssessment) => {
    switch (assessment.status) {
      case 'passed':
        return (
          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold flex items-center gap-1">
            <CheckCircle className="w-4 h-4" />
            Passed ({assessment.score}%)
          </span>
        )
      case 'failed':
        return (
          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-semibold flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            Failed ({assessment.score}%)
          </span>
        )
      case 'in-progress':
        return (
          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold flex items-center gap-1">
            <Clock className="w-4 h-4" />
            In Progress
          </span>
        )
      default:
        return null
    }
  }

  const filteredAssessments = assessments.filter(assessment => {
    const matchesFilter = filter === 'all' || assessment.status === filter
    const matchesCategory = selectedCategory === 'all' || assessment.category === selectedCategory
    return matchesFilter && matchesCategory
  })

  const passedCount = assessments.filter(a => a.status === 'passed').length
  const averageScore = assessments.filter(a => a.score).reduce((sum, a) => sum + (a.score || 0), 0) / assessments.filter(a => a.score).length || 0

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="h-64 bg-gray-300 rounded"></div>
                ))}
              </div>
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <Award className="w-8 h-8 text-blue-700" />
              Skill Assessments
            </h1>
            <p className="text-gray-600">
              Validate your skills with MXLinkin assessments and earn badges
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Total Assessments</p>
                  <p className="text-3xl font-bold text-gray-900">{assessments.length}</p>
                </div>
                <BookOpen className="w-12 h-12 text-blue-100 bg-blue-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Passed</p>
                  <p className="text-3xl font-bold text-gray-900">{passedCount}</p>
                </div>
                <Trophy className="w-12 h-12 text-green-100 bg-green-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Average Score</p>
                  <p className="text-3xl font-bold text-gray-900">{averageScore.toFixed(0)}%</p>
                </div>
                <Star className="w-12 h-12 text-yellow-100 bg-yellow-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">In Progress</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {assessments.filter(a => a.status === 'in-progress').length}
                  </p>
                </div>
                <Clock className="w-12 h-12 text-purple-100 bg-purple-50 p-2 rounded-lg" />
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Status
                </label>
                <div className="flex gap-2">
                  {(['all', 'not-started', 'passed', 'failed'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-4 py-2 rounded-full font-semibold transition ${
                        filter === f
                          ? 'bg-blue-700 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {f.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Assessments Grid */} {filteredAssessments.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAssessments.map(assessment => (
                <div
                  key={assessment.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 mb-2">
                        {assessment.skillName}
                      </h3>
                      <p className="text-sm text-gray-600 mb-3">
                        {assessment.category}
                      </p>
                    </div>
                    {assessment.badge && (
                      <div className="text-center">
                        <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-1" />
                        <span className="text-xs font-semibold text-yellow-700">
                          {assessment.badge}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getDifficultyColor(assessment.difficulty)}`}>
                        {assessment.difficulty.charAt(0).toUpperCase() + assessment.difficulty.slice(1)}
                      </span>
                      {getStatusBadge(assessment)}
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600 mb-4">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      {assessment.duration} minutes
                    </div>
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      {assessment.questions} questions
                    </div>
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4" />
                      {assessment.passingScore}% to pass
                    </div>
                  </div>

                  {assessment.status === 'passed' && assessment.percentile && (
                    <div className="mb-4 p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-green-900">
                          Your Percentile
                        </span>
                        <span className="text-lg font-bold text-green-700">
                          Top {100 - assessment.percentile}%
                        </span>
                      </div>
                      <div className="w-full bg-green-200 rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all"
                          style={{ width: `${assessment.percentile}%` }}
                        ></div>
                      </div>
                    </div>
                  )} {assessment.completedDate && (
                    <p className="text-xs text-gray-600 mb-4">
                      Completed {new Date(assessment.completedDate).toLocaleDateString('en-US', { 
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  )}

                  <div className="flex gap-2">
                    {assessment.status === 'not-started' ? (
                      <button className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2">
                        <Play className="w-4 h-4" />
                        Start Assessment
                      </button>
                    ) : assessment.status === 'in-progress' ? (
                      <button className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2">
                        Continue
                      </button>
                    ) : assessment.status === 'failed' ? (
                      <button className="flex-1 px-4 py-2 bg-orange-700 hover:bg-orange-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2">
                        Retake
                      </button>
                    ) : (
                      <>
                        <button className="flex-1 px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          View Badge
                        </button>
                        <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition">
                          <TrendingUp className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                No assessments found
              </h3>
              <p className="text-gray-600">
                Try adjusting your filters
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
