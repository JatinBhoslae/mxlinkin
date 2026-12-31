'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { 
  Award, 
  ThumbsUp, 
  User, 
  TrendingUp,
  CheckCircle,
  XCircle,
  MessageSquare,
  Send,
  Plus,
  Filter,
  Search
} from 'lucide-react'

interface Endorsement {
  id: string,
  skill: string,
  endorsedBy: {
    id: string,
    name: string,
    title: string,
    avatar: string,
    company: string
  },
  endorsedAt: string
}

interface Skill {
  id: string,
  name: string,
  endorsementCount: number,
  topEndorsers: Array<{
    id: string,
    name: string,
    avatar: string
  }>,
  isTopSkill: boolean
}

interface PendingEndorsement {
  id: string,
  from: {
    id: string,
    name: string,
    title: string,
    avatar: string
  },
  skills: string[],
  requestedAt: string
}

export default function EndorsementsPage() {
  const [skills, setSkills] = useState<Skill[]>([])
  const [recentEndorsements, setRecentEndorsements] = useState<Endorsement[]>([])
  const [pendingRequests, setPendingRequests] = useState<PendingEndorsement[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'top' | 'recent'>('all')
  const [showRequestModal, setShowRequestModal] = useState(false)

  useEffect(() => {
    fetchEndorsements()
  }, [])

  const fetchEndorsements = async () => {
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setSkills([
      {
        id: '1',
        name: 'JavaScript',
        endorsementCount: 45,
        isTopSkill: true,
        topEndorsers: [
          { id: '1', name: 'Sarah Johnson', avatar: '' }, { id: '2', name: 'Michael Chen', avatar: '' }, { id: '3', name: 'Emily Rodriguez', avatar: '' }
        ]
      }, {
          id: '2',
        name: 'React',
        endorsementCount: 38,
        isTopSkill: true,
        topEndorsers: [
          { id: '1', name: 'David Kim', avatar: '' }, { id: '2', name: 'Jessica Park', avatar: '' }
        ]
      }, {
          id: '3',
        name: 'Node.js',
        endorsementCount: 32,
        isTopSkill: true,
        topEndorsers: [
          { id: '1', name: 'Alex Thompson', avatar: '' }
        ]
      }, {
          id: '4',
        name: 'TypeScript',
        endorsementCount: 28,
        isTopSkill: false,
        topEndorsers: []
      }, {
          id: '5',
        name: 'Python',
        endorsementCount: 24,
        isTopSkill: false,
        topEndorsers: []
      }, {
          id: '6',
        name: 'AWS',
        endorsementCount: 22,
        isTopSkill: false,
        topEndorsers: []
      }, {
          id: '7',
        name: 'Docker',
        endorsementCount: 18,
        isTopSkill: false,
        topEndorsers: []
      }, {
          id: '8',
        name: 'GraphQL',
        endorsementCount: 15,
        isTopSkill: false,
        topEndorsers: []
      }
    ])

    setRecentEndorsements([
      {
        id: '1',
        skill: 'JavaScript',
        endorsedBy: {
          id: '1',
          name: 'Sarah Johnson',
          title: 'Senior Software Engineer',
          avatar: '',
          company: 'Google'
        },
        endorsedAt: '2026-01-30T10:30:00Z'
      }, {
          id: '2',
        skill: 'React',
        endorsedBy: {
          id: '2',
          name: 'Michael Chen',
          title: 'Tech Lead',
          avatar: '',
          company: 'Meta'
        },
        endorsedAt: '2026-01-29T14:15:00Z'
      }, {
          id: '3',
        skill: 'Node.js',
        endorsedBy: {
          id: '3',
          name: 'Emily Rodriguez',
          title: 'Full Stack Developer',
          avatar: '',
          company: 'Amazon'
        },
        endorsedAt: '2026-01-28T09:45:00Z'
      }, {
          id: '4',
        skill: 'TypeScript',
        endorsedBy: {
          id: '4',
          name: 'David Kim',
          title: 'Senior Frontend Engineer',
          avatar: '',
          company: 'Airbnb'
        },
        endorsedAt: '2026-01-27T16:20:00Z'
      },
      {
        id: '5',
        skill: 'Python',
        endorsedBy: {
          id: '5',
          name: 'Jessica Park',
          title: 'Data Engineer',
          avatar: '',
          company: 'Netflix'
        },
        endorsedAt: '2026-01-26T11:00:00Z'
      }
    ])

    setPendingRequests([
      {
        id: '1',
        from: {
          id: '1',
          name: 'Alex Thompson',
          title: 'Software Engineer',
          avatar: ''
        },
        skills: ['React', 'JavaScript', 'TypeScript'],
        requestedAt: '2026-01-29T10:00:00Z'
      },
      {
        id: '2',
        from: {
          id: '2',
          name: 'Maria Garcia',
          title: 'Frontend Developer',
          avatar: ''
        },
        skills: ['CSS', 'UI/UX Design'],
        requestedAt: '2026-01-28T15:30:00Z'
      }
    ])

    setLoading(false)
  }

  const handleEndorseSkill = (requestId: string, skillName: string) => {
    alert(`Endorsed ${skillName}`)
    // Update pending requests
    setPendingRequests(prev => 
      prev.map(req => 
        req.id === requestId 
          ? { ...req, skills: req.skills.filter(s => s !== skillName) }
          : req
      ).filter(req => req.skills.length > 0)
    )
  }

  const handleRequestEndorsement = () => {
    setShowRequestModal(true)
  }

  const handleSayThanks = (name: string) => {
    alert(`Sent a thank you note to ${name}`)
  }

  const handleViewAllForSkill = (skillName: string) => {
    setSearchQuery(skillName)
    setFilterType('all')
  }

  const handleAskForSkill = (skillName: string) => {
    setSearchQuery(skillName)
    setShowRequestModal(true)
  }

  const filteredSkills = skills.filter(skill => {
    const matchesSearch = skill.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = 
      filterType === 'all' ? true :
      filterType === 'top' ? skill.isTopSkill :
      filterType === 'recent' ? skill.endorsementCount > 0 : true
    
    return matchesSearch && matchesFilter
  })

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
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
              Skill Endorsements
            </h1>
            <p className="text-gray-600">
              Manage endorsements from your professional network
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Total Skills</p>
                  <p className="text-3xl font-bold text-gray-900">{skills.length}</p>
                </div>
                <Award className="w-12 h-12 text-blue-700 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Total Endorsements</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {skills.reduce((sum, skill) => sum + skill.endorsementCount, 0)}
                  </p>
                </div>
                <ThumbsUp className="w-12 h-12 text-green-700 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Top Skills</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {skills.filter(s => s.isTopSkill).length}
                  </p>
                </div>
                <TrendingUp className="w-12 h-12 text-purple-700 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Pending Requests</p>
                  <p className="text-3xl font-bold text-gray-900">{pendingRequests.length}</p>
                </div>
                <MessageSquare className="w-12 h-12 text-orange-700 opacity-20" />
              </div>
            </div>
          </div>

          {/* Pending Endorsement Requests */}
          {pendingRequests.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200 mb-8">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-xl font-bold text-gray-900">Pending Endorsement Requests</h3>
                <p className="text-sm text-gray-600 mt-1">
                  People who have asked you to endorse their skills
                </p>
              </div>
              <div className="divide-y divide-gray-200">
                {pendingRequests.map(request => (
                  <div key={request.id} className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                        {request.from.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-bold text-gray-900">{request.from.name}</p>
                            <p className="text-sm text-gray-600">{request.from.title}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              Requested {new Date(request.requestedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {request.skills.map(skill => (
                            <button
                              key={skill}
                              onClick={() => handleEndorseSkill(request.id, skill)}
                              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full text-sm font-semibold transition flex items-center gap-2"
                            >
                              <ThumbsUp className="w-4 h-4" />
                              Endorse {skill}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Endorsements */}
          <div className="bg-white rounded-lg border border-gray-200 mb-8">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Recent Endorsements</h3>
              <p className="text-sm text-gray-600 mt-1">
                Your latest skill endorsements from connections
              </p>
            </div>
            <div className="divide-y divide-gray-200">
              {recentEndorsements.map(endorsement => (
                <div key={endorsement.id} className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center text-white font-bold">
                      {endorsement.endorsedBy.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-gray-900">{endorsement.endorsedBy.name}</p>
                        <span className="text-gray-600">endorsed you for</span>
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                          {endorsement.skill}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {endorsement.endorsedBy.title} at {endorsement.endorsedBy.company}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(endorsement.endorsedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleSayThanks(endorsement.endorsedBy.name)}
                      className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                    >
                      Say Thanks
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Your Skills */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Your Skills</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Manage your skills and endorsements
                  </p>
                </div>
                <button
                  onClick={handleRequestEndorsement}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Request Endorsement
                </button>
              </div>

              {/* Search and Filter */}
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search skills..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilterType('all')}
                    className={`px-4 py-2 rounded-lg font-semibold transition ${
                      filterType === 'all'
                        ? 'bg-blue-700 text-white'
                        : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setFilterType('top')}
                    className={`px-4 py-2 rounded-lg font-semibold transition ${
                      filterType === 'top'
                        ? 'bg-blue-700 text-white'
                        : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Top Skills
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">,
                {filteredSkills.map(skill => (
                  <div
                    key={skill.id}
                    className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-bold text-gray-900">{skill.name}</p>,
                          {skill.isTopSkill && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold flex items-center gap-1">
                              <Award className="w-3 h-3" />
                              Top Skill
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mb-2">,
                          {skill.endorsementCount} endorsement{skill.endorsementCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <ThumbsUp className="w-5 h-5 text-blue-700" />
                    </div>

                    {skill.topEndorsers.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs text-gray-600 mb-2">Top endorsers:</p>
                        <div className="flex -space-x-2">,
                          {skill.topEndorsers.slice(0, 3).map((endorser, index) => (
                            <div
                              key={endorser.id}
                              className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white"
                              title={endorser.name}
                            >,
                              {endorser.name.charAt(0)}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewAllForSkill(skill.name)}
                        className="flex-1 px-3 py-2 border border-gray-300 text-gray-900 rounded-lg text-sm font-semibold hover:bg-white transition"
                      >
                        View All
                      </button>
                      <button
                        onClick={() => handleAskForSkill(skill.name)}
                        className="px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-sm font-semibold transition flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        Ask
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Request Endorsement Modal */}, {showRequestModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900">Request Endorsements</h3>
              <p className="text-sm text-gray-600 mt-1">
                Ask your connections to endorse your skills
              </p>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4">
                Select skills you'd like to be endorsed for and choose connections to ask.'
              </p>
              <div className="space-y-4">,
                {/* Add form content here */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-900">
                    This feature will allow you to select skills and connections to request endorsements.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowRequestModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowRequestModal(false)
                  alert('Endorsement requests queued')
                }}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition"
              >
                Send Requests
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
