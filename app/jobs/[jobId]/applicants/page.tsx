'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { TrendingUp, Star, Award, Target, CheckCircle, XCircle, Clock, Users, Filter, Download } from 'lucide-react'

interface Candidate {
  id: string,
  name: string,
  avatar: string,
  title: string,
  location: string,
  experience: string,
  education: string,
  skills: string[],
  aiScore: number,
  matchReasons: string[],
  appliedDate: string,
  status: 'new' | 'reviewing' | 'interviewing' | 'rejected' | 'hired',
  resumeUrl: string,
  linkedinUrl: string
  assessmentScore?: number
}

export default function ApplicantRankingPage() {
  const params = useParams()
  const router = useRouter()
  const jobId = (params?.jobId as string) || ''

  const [job, setJob] = useState<any>(null)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('aiScore')

  useEffect(() => {
    const fetchData = async () => {
      await new Promise(resolve => setTimeout(resolve, 900))
      
      setJob({
        id: jobId,
        title: 'Senior Full Stack Engineer',
        company: 'Google',
        totalApplicants: 234
      })

      setCandidates([
        {
          id: '1',
          name: 'Sarah Johnson',
          avatar: 'https://i.pravatar.cc/150?img=1',
          title: 'Senior Software Engineer',
          location: 'San Francisco, CA',
          experience: '8 years',
          education: 'MS Computer Science, Stanford',
          skills: ['React', 'Node.js', 'TypeScript', 'AWS', 'System Design'],
          aiScore: 95,
          matchReasons: [
            'Strong React & Node.js experience (5+ years)',
            'Previously worked at similar-scale companies',
            'Stanford CS degree matches job requirements',
            'System design expertise evident in portfolio'
          ],
          appliedDate: '2 days ago',
          status: 'new',
          resumeUrl: '#',
          linkedinUrl: '#',
          assessmentScore: 92
        }, {
          id: '2',
          name: 'Michael Chen',
          avatar: 'https://i.pravatar.cc/150?img=12',
          title: 'Full Stack Developer',
          location: 'Seattle, WA',
          experience: '6 years',
          education: 'BS Computer Science, MIT',
          skills: ['TypeScript', 'React', 'Python', 'Docker', 'GraphQL'],
          aiScore: 89,
          matchReasons: [
            'Excellent TypeScript and React skills',
            'Strong CS fundamentals from MIT',
            'Experience with microservices architecture',
            'Active open-source contributor'
          ],
          appliedDate: '1 day ago',
          status: 'reviewing',
          resumeUrl: '#',
          linkedinUrl: '#',
          assessmentScore: 88
        }, {
          id: '3',
          name: 'Emily Rodriguez',
          avatar: 'https://i.pravatar.cc/150?img=5',
          title: 'Software Engineer',
          location: 'Austin, TX',
          experience: '5 years',
          education: 'BS Software Engineering, UC Berkeley',
          skills: ['JavaScript', 'Vue.js', 'Node.js', 'MongoDB', 'Redis'],
          aiScore: 84,
          matchReasons: [
            'Solid full-stack development background',
            'Experience with high-traffic applications',
            'Strong problem-solving skills',
            'Quick learner with diverse tech stack'
          ],
          appliedDate: '3 days ago',
          status: 'interviewing',
          resumeUrl: '#',
          linkedinUrl: '#'
        }, {
          id: '4',
          name: 'David Kim',
          avatar: 'https://i.pravatar.cc/150?img=14',
          title: 'Lead Engineer',
          location: 'New York, NY',
          experience: '10 years',
          education: 'MS Computer Engineering, Carnegie Mellon',
          skills: ['Java', 'React', 'Kubernetes', 'PostgreSQL', 'Leadership'],
          aiScore: 82,
          matchReasons: [
            'Extensive leadership experience',
            'Proven track record at enterprise scale',
            'Strong technical and soft skills balance'
          ],
          appliedDate: '5 days ago',
          status: 'new',
          resumeUrl: '#',
          linkedinUrl: '#',
          assessmentScore: 85
        }, {
          id: '5',
          name: 'Jessica Park',
          avatar: 'https://i.pravatar.cc/150?img=9',
          title: 'Software Development Engineer',
          location: 'Boston, MA',
          experience: '4 years',
          education: 'BS Computer Science, Harvard',
          skills: ['Python', 'React', 'AWS', 'Machine Learning', 'APIs'],
          aiScore: 78,
          matchReasons: [
            'Strong technical foundation from Harvard',
            'Experience with cloud infrastructure',
            'ML background adds unique value'
          ],
          appliedDate: '1 week ago',
          status: 'reviewing',
          resumeUrl: '#',
          linkedinUrl: '#'
        }, {
          id: '6',
          name: 'Alex Thompson',
          avatar: 'https://i.pravatar.cc/150?img=8',
          title: 'Frontend Developer',
          location: 'Portland, OR',
          experience: '3 years',
          education: 'BS Web Development, Oregon State',
          skills: ['React', 'CSS', 'JavaScript', 'UI/UX', 'Testing'],
          aiScore: 72,
          matchReasons: [
            'Strong frontend expertise',
            'Good cultural fit indicators',
            'Portfolio shows attention to detail'
          ],
          appliedDate: '1 week ago',
          status: 'new',
          resumeUrl: '#',
          linkedinUrl: '#'
        }
      ])

      setLoading(false)
    }

    fetchData()
  }, [jobId])

  const filteredCandidates = candidates.filter(candidate => {
    if (filter === 'all') return true
    return candidate.status === filter
  })

  const sortedCandidates = [...filteredCandidates].sort((a, b) => {
    if (sortBy === 'aiScore') return b.aiScore - a.aiScore
    if (sortBy === 'date') return new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime()
    // experience
    const expA = parseInt(a.experience)
    const expB = parseInt(b.experience)
    return expB - expA
  })

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-100'
    if (score >= 80) return 'text-blue-600 bg-blue-100'
    if (score >= 70) return 'text-yellow-600 bg-yellow-100'
    return 'text-gray-600 bg-gray-100'
  }

  const getStatusBadge = (status: Candidate['status']) => {
    const styles = {
      new: 'bg-blue-100 text-blue-700',
      reviewing: 'bg-yellow-100 text-yellow-700',
      interviewing: 'bg-purple-100 text-purple-700',
      rejected: 'bg-red-100 text-red-700',
      hired: 'bg-green-100 text-green-700'
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status]}`}>,
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  const updateStatus = (candidateId: string, newStatus: Candidate['status']) => {
    setCandidates(candidates.map(c => 
      c.id === candidateId ? { ...c, status: newStatus } : c
    ))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-32 bg-gray-300 rounded"></div>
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
        <main className="flex-1 max-w-[1400px] mx-auto px-6 py-6 w-full">,
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => router.push(`/jobs/${jobId}`)}
              className="text-blue-700 hover:underline mb-4"
            >
              ← Back to Job Posting
            </button>
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-blue-700" />
              AI-Powered Applicant Ranking
            </h1>
            <p className="text-gray-600">,
              {job?.title} • {job?.totalApplicants} total applicants
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Total Applicants</p>
                  <p className="text-3xl font-bold text-gray-900">{candidates.length}</p>
                </div>
                <Users className="w-12 h-12 text-blue-100 bg-blue-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">New</p>
                  <p className="text-3xl font-bold text-gray-900">,
                    {candidates.filter(c => c.status === 'new').length}
                  </p>
                </div>
                <Star className="w-12 h-12 text-yellow-100 bg-yellow-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Reviewing</p>
                  <p className="text-3xl font-bold text-gray-900">,
                    {candidates.filter(c => c.status === 'reviewing').length}
                  </p>
                </div>
                <Clock className="w-12 h-12 text-orange-100 bg-orange-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Interviewing</p>
                  <p className="text-3xl font-bold text-gray-900">,
                    {candidates.filter(c => c.status === 'interviewing').length}
                  </p>
                </div>
                <Award className="w-12 h-12 text-purple-100 bg-purple-50 p-2 rounded-lg" />
              </div>
            </div>
          </div>

          {/* Filters & Sort */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex gap-2">,
                {(['all', 'new', 'reviewing', 'interviewing'] as const).map(status => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-full font-semibold transition ${
                      filter === status
                        ? 'bg-blue-700 text-white'
                        : 'bg-white border border-gray-200 text-gray-900'
                    }`}
                  >,
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>

              <div className="flex gap-3 items-center">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                >
                  <option value="aiScore">AI Score (Highest)</option>
                  <option value="date">Application Date</option>
                  <option value="experience">Years of Experience</option>
                </select>

                <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
            </div>
          </div>

          {/* Candidates List */}
          <div className="space-y-4">,
            {sortedCandidates.map((candidate, index) => (
              <div
                key={candidate.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
              >
                <div className="flex items-start gap-6">,
                  {/* Rank Badge */}
                  <div className="flex-shrink-0 text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-2">
                      <span className="text-xl font-bold text-blue-700">#{index + 1}</span>
                    </div>
                  </div>

                  {/* Avatar */}
                  <img
                    src={candidate.avatar}
                    alt={candidate.name}
                    className="w-20 h-20 rounded-full border-2 border-gray-200"
                  />

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 mb-1">,
                          {candidate.name}
                        </h3>
                        <p className="text-gray-600 mb-2">{candidate.title}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>{candidate.location}</span>
                          <span>•</span>
                          <span>{candidate.experience} experience</span>
                          <span>•</span>
                          <span>{candidate.education}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className={`px-4 py-2 rounded-lg font-bold text-2xl ${getScoreColor(candidate.aiScore)}`}>,
                          {candidate.aiScore}
                        </div>
                        <p className="text-xs text-gray-600">AI Match Score</p>,
                        {getStatusBadge(candidate.status)}
                      </div>
                    </div>

                    {/* Skills */}
                    <div className="flex flex-wrap gap-2 mb-4">,
                      {candidate.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full"
                        >,
                          {skill}
                        </span>
                      ))}
                    </div>

                    {/* Match Reasons */}
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                        <Target className="w-4 h-4 text-green-600" />
                        Why this candidate is a strong match
                      </h4>
                      <ul className="space-y-1">
                        {candidate.matchReasons.map((reason, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                            <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Assessment Score */}
                    {candidate.assessmentScore && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="text-gray-700 font-semibold">Technical Assessment</span>
                          <span className="text-gray-900 font-bold">{candidate.assessmentScore}/100</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-600 rounded-full"
                            style={{ width: `${candidate.assessmentScore}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => updateStatus(candidate.id, 'interviewing')}
                        disabled={candidate.status === 'interviewing'}
                        className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg font-semibold transition"
                      >
                        Move to Interview
                      </button>
                      <button
                        onClick={() => updateStatus(candidate.id, 'rejected')}
                        disabled={candidate.status === 'rejected'}
                        className="px-4 py-2 border border-red-300 text-red-600 rounded-lg font-semibold hover:bg-red-50 transition"
                      >
                        Reject
                      </button>
                      <a
                        href={candidate.resumeUrl}
                        className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                      >
                        View Resume
                      </a>
                      <a
                        href={candidate.linkedinUrl}
                        className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                      >
                        MXLinkin Profile
                      </a>
                      <span className="ml-auto text-sm text-gray-600">
                        Applied {candidate.appliedDate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}