'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { ArrowLeft, TrendingUp, Users, Briefcase, Award, DollarSign, BookOpen, Share2, ThumbsUp } from 'lucide-react'
import Link from 'next/link'

interface SkillDetail {
  id: string
  name: string
  category: string
  description: string
  endorsementCount: number
  peopleEndorsing: number
  trendScore: number
  inDemand: boolean
  salaryImpact: number
  topCompanies: string[]
  relatedSkills: string[]
  jobOpenings: number
  learningResources: Array<{ title: string; url: string; type: string }>
  averageSalary: number
  topJobs: string[]
}

export default function SkillDetailPage() {
  const { data: session } = useSession()
  const params = useParams()
  const skillId = (params?.id as string) || ''
  const [skill, setSkill] = useState<SkillDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEndorsing, setIsEndorsing] = useState(false)

  useEffect(() => {
    fetchSkillDetail()
  }, [skillId])

  const fetchSkillDetail = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 800))

      // Mock data
      const mockSkill: SkillDetail = {
        id: skillId,
        name: 'Product Management',
        category: 'Leadership',
        description: 'Strategic product planning, development, and market launch. Includes roadmapping, user research, and cross-functional collaboration.',
        endorsementCount: 12450,
        peopleEndorsing: 8932,
        trendScore: 98,
        inDemand: true,
        salaryImpact: 45000,
        topCompanies: ['Google', 'Meta', 'Apple', 'Microsoft', 'Amazon'],
        relatedSkills: ['Strategic Planning', 'Data Analysis', 'Leadership', 'Communication', 'User Research'],
        jobOpenings: 3240,
        averageSalary: 165000,
        topJobs: ['Senior Product Manager', 'Product Manager', 'Associate Product Manager', 'Product Lead'],
        learningResources: [
          { title: 'Product Management Fundamentals', url: '#', type: 'Course' },
          { title: 'Cracking the PM Interview', url: '#', type: 'Book' },
          { title: 'Product Strategy Masterclass', url: '#', type: 'Course' }
        ]
      }

      setSkill(mockSkill)
    } catch (error) {
      console.error('Failed to fetch skill details:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEndorse = async () => {
    try {
      setIsEndorsing(true)
      await new Promise(resolve => setTimeout(resolve, 1000))
      if (skill) {
        setSkill({
          ...skill,
          endorsementCount: skill.endorsementCount + 1,
          peopleEndorsing: skill.peopleEndorsing + 1
        })
      }
    } catch (error) {
      console.error('Failed to endorse skill:', error)
    } finally {
      setIsEndorsing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {loading ? (
            <div className="space-y-6">
              <div className="h-64 bg-white rounded-lg border border-gray-200 animate-pulse"></div>
              <div className="h-40 bg-white rounded-lg border border-gray-200 animate-pulse"></div>
            </div>
          ) : !skill ? (
            <p className="text-gray-600">Skill not found</p>
          ) : (
            <>
          {/* Back Button */}
          <Link href="/skills">
            <button className="flex items-center gap-2 text-blue-700 font-semibold mb-6 hover:text-blue-800 transition">
              <ArrowLeft className="w-4 h-4" />
              Back to Skills
            </button>
          </Link>

          {/* Hero Section */}
          <div className="bg-white rounded-lg border border-gray-200 p-8 mb-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                    <Award className="w-8 h-8 text-white" />
                  </div>
                  {skill.inDemand && (
                    <span className="px-3 py-1 bg-green-100 rounded-full text-sm font-semibold text-green-700">
                      In Demand
                    </span>
                  )}
                </div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">{skill.name}</h1>
                <p className="text-gray-600 mb-4">{skill.description}</p>
              </div>
              <button
                onClick={handleEndorse}
                disabled={isEndorsing}
                className="px-6 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-full font-semibold transition flex items-center gap-2 flex-shrink-0"
              >
                <ThumbsUp className="w-4 h-4" />
                {isEndorsing ? 'Endorsing...' : 'Endorse'}
              </button>
            </div>

            {/* Key Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-gray-200">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Endorsements</p>
                <p className="text-3xl font-bold text-gray-900">{(skill.endorsementCount / 1000).toFixed(1)}K</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Endorsers</p>
                <p className="text-3xl font-bold text-gray-900">{(skill.peopleEndorsing / 1000).toFixed(1)}K</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Trending Score</p>
                <p className="text-3xl font-bold text-blue-700">{skill.trendScore}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Salary Impact</p>
                <p className="text-3xl font-bold text-green-700">+${(skill.salaryImpact / 1000).toFixed(0)}K</p>
              </div>
            </div>
          </div>

          {/* Career Insights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <Briefcase className="w-6 h-6 text-blue-700" />
                <h3 className="text-lg font-bold text-gray-900">Job Openings</h3>
              </div>
              <p className="text-4xl font-bold text-blue-700 mb-2">{skill.jobOpenings.toLocaleString()}</p>
              <p className="text-sm text-gray-600">active positions requiring this skill</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <DollarSign className="w-6 h-6 text-green-700" />
                <h3 className="text-lg font-bold text-gray-900">Average Salary</h3>
              </div>
              <p className="text-4xl font-bold text-green-700 mb-2">${(skill.averageSalary / 1000).toFixed(0)}K</p>
              <p className="text-sm text-gray-600">median annual salary</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="w-6 h-6 text-orange-700" />
                <h3 className="text-lg font-bold text-gray-900">Market Demand</h3>
              </div>
              <p className="text-4xl font-bold text-orange-700 mb-2">↑ 12%</p>
              <p className="text-sm text-gray-600">growth year-over-year</p>
            </div>
          </div>

          {/* Companies & Jobs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Top Companies</h3>
              <div className="grid grid-cols-2 gap-3">
                {skill.topCompanies.map((company, idx) => (
                  <div key={idx} className="px-4 py-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="font-semibold text-gray-900 text-center">{company}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Top Job Titles</h3>
              <div className="space-y-3">
                {skill.topJobs.map((job, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="font-semibold text-gray-900">{job}</p>
                    <Users className="w-4 h-4 text-gray-600" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Related Skills */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Related Skills</h3>
            <div className="flex flex-wrap gap-3">
              {skill.relatedSkills.map((relatedSkill, idx) => (
                <Link key={idx} href="/skills">
                  <button className="px-4 py-2 bg-blue-50 border border-blue-200 rounded-full text-blue-700 font-semibold hover:bg-blue-100 transition">
                    {relatedSkill}
                  </button>
                </Link>
              ))}
            </div>
          </div>

          {/* Learning Resources */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <BookOpen className="w-6 h-6 text-blue-700" />
              <h3 className="text-xl font-bold text-gray-900">Learning Resources</h3>
            </div>
            <div className="space-y-3">
              {skill.learningResources.map((resource, idx) => (
                <a
                  key={idx}
                  href={resource.url}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition group"
                >
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 group-hover:text-blue-700 transition">
                      {resource.title}
                    </p>
                    <p className="text-sm text-gray-600">{resource.type}</p>
                  </div>
                  <Share2 className="w-4 h-4 text-gray-600 group-hover:text-blue-700 transition" />
                </a>
              ))}
            </div>
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
