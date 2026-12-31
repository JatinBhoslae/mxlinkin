'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, Award, CheckCircle, Clock, Filter, Download } from 'lucide-react'

interface ScoreBreakdown {
  experienceScore: number
  educationScore: number
  skillsScore: number
  applicationQualityScore: number
}

interface RankedApplicant {
  applicationId: string
  applicant: {
    id: string
    name: string
    email: string
    image?: string
    headline?: string
    location?: string
    yearsOfExperience: number
    education: any[]
    topSkills: any[]
    recentExperience: any[]
  }
  status: string
  appliedAt: string
  score: number
  scoreBreakdown: ScoreBreakdown
}

export function ApplicantRankingUI({ jobId }: { jobId: string }) {
  const [applicants, setApplicants] = useState<RankedApplicant[]>([])
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<'score' | 'recency'>('score')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    rankApplicants()
  }, [jobId])

  const rankApplicants = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (statusFilter) params.append('status', statusFilter)

      const response = await fetch(`/api/jobs/${jobId}/applicants/rank?${params}`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to rank applicants')

      const data = await response.json()
      setApplicants(data.applicants || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error ranking applicants')
    } finally {
      setLoading(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    if (score >= 40) return 'text-orange-600'
    return 'text-red-600'
  }

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-50 border-green-200'
    if (score >= 60) return 'bg-yellow-50 border-yellow-200'
    if (score >= 40) return 'bg-orange-50 border-orange-200'
    return 'bg-red-50 border-red-200'
  }

  const sortedApplicants = [...applicants].sort((a, b) => {
    if (sortBy === 'score') return b.score - a.score
    return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-blue-600" />
            Applicant Rankings
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            AI-powered ranking based on experience, education, and skills
          </p>
        </div>
        <button
          onClick={rankApplicants}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Ranking...' : 'Recalculate Scores'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-600" />
          <select
            value={statusFilter || ''}
            onChange={(e) => setStatusFilter(e.target.value || null)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="APPLIED">Applied</option>
            <option value="REVIEWED">Reviewed</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="REJECTED">Rejected</option>
            <option value="ACCEPTED">Accepted</option>
          </select>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'score' | 'recency')}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="score">Sort by Score (Highest)</option>
          <option value="recency">Sort by Recency</option>
        </select>

        <button className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 font-semibold">Total Applicants</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{applicants.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 font-semibold">Top Candidate Score</p>
          <p className="text-2xl font-bold text-green-600 mt-2">
            {applicants[0]?.score ? Math.round(applicants[0].score) : '—'}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 font-semibold">Average Score</p>
          <p className="text-2xl font-bold text-blue-600 mt-2">
            {applicants.length > 0
              ? Math.round(applicants.reduce((sum, a) => sum + a.score, 0) / applicants.length)
              : '—'}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-600 font-semibold">Strong Candidates (80+)</p>
          <p className="text-2xl font-bold text-purple-600 mt-2">
            {applicants.filter((a) => a.score >= 80).length}
          </p>
        </div>
      </div>

      {/* Applicants List */}
      <div className="space-y-4">
        {sortedApplicants.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
            <p className="text-gray-600">No applicants to rank yet</p>
          </div>
        ) : (
          sortedApplicants.map((applicant, idx) => (
            <div
              key={applicant.applicationId}
              className={`border rounded-lg p-5 transition-all hover:shadow-md ${getScoreBg(applicant.score)}`}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Left: Applicant Info */}
                <div className="flex gap-4 flex-1">
                  {applicant.applicant.image && (
                    <img
                      src={applicant.applicant.image}
                      alt={applicant.applicant.name}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  )}
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-gray-900">
                          #{idx + 1} - {applicant.applicant.name}
                        </p>
                        {applicant.applicant.headline && (
                          <p className="text-sm text-gray-600">{applicant.applicant.headline}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                          {applicant.applicant.yearsOfExperience > 0 && (
                            <span>
                              📅 {applicant.applicant.yearsOfExperience.toFixed(1)} years experience
                            </span>
                          )}
                          {applicant.applicant.location && (
                            <span>📍 {applicant.applicant.location}</span>
                          )}
                          <span>📧 {applicant.applicant.email}</span>
                        </div>
                      </div>
                    </div>

                    {/* Skills */}
                    {applicant.applicant.topSkills.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs font-semibold text-gray-700 mb-2">Top Skills:</p>
                        <div className="flex flex-wrap gap-2">
                          {applicant.applicant.topSkills.map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 bg-white bg-opacity-60 text-gray-700 text-xs rounded-full border border-current border-opacity-20"
                            >
                              {skill.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Score Card */}
                <div className="flex flex-col items-end gap-3">
                  {/* Main Score */}
                  <div className="text-center">
                    <p className="text-xs text-gray-600 font-semibold">Match Score</p>
                    <p className={`text-3xl font-bold ${getScoreColor(applicant.score)}`}>
                      {Math.round(applicant.score)}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">/100</p>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-1">
                    {applicant.status === 'ACCEPTED' ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <Clock className="h-4 w-4 text-gray-600" />
                    )}
                    <span className="text-xs font-semibold text-gray-700 capitalize">
                      {applicant.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Score Breakdown */}
              <div className="mt-4 pt-4 border-t border-current border-opacity-20">
                <p className="text-xs font-semibold text-gray-700 mb-3">Score Breakdown:</p>
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <p className="text-xs text-gray-600">Experience</p>
                    <p className="text-lg font-bold text-gray-900">
                      {applicant.scoreBreakdown.experienceScore}
                    </p>
                    <div className="w-full bg-white bg-opacity-50 h-2 rounded-full mt-1">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{
                          width: `${(applicant.scoreBreakdown.experienceScore / 40) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Education</p>
                    <p className="text-lg font-bold text-gray-900">
                      {applicant.scoreBreakdown.educationScore}
                    </p>
                    <div className="w-full bg-white bg-opacity-50 h-2 rounded-full mt-1">
                      <div
                        className="h-full bg-green-600 rounded-full"
                        style={{
                          width: `${(applicant.scoreBreakdown.educationScore / 20) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Skills</p>
                    <p className="text-lg font-bold text-gray-900">
                      {applicant.scoreBreakdown.skillsScore}
                    </p>
                    <div className="w-full bg-white bg-opacity-50 h-2 rounded-full mt-1">
                      <div
                        className="h-full bg-purple-600 rounded-full"
                        style={{
                          width: `${(applicant.scoreBreakdown.skillsScore / 30) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Application</p>
                    <p className="text-lg font-bold text-gray-900">
                      {applicant.scoreBreakdown.applicationQualityScore}
                    </p>
                    <div className="w-full bg-white bg-opacity-50 h-2 rounded-full mt-1">
                      <div
                        className="h-full bg-orange-600 rounded-full"
                        style={{
                          width: `${(applicant.scoreBreakdown.applicationQualityScore / 10) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-4 border-t border-current border-opacity-20 flex gap-2">
                <button className="px-3 py-1.5 text-sm font-semibold text-blue-600 hover:bg-blue-100 rounded transition-colors">
                  View Profile
                </button>
                <button className="px-3 py-1.5 text-sm font-semibold text-gray-700 border border-gray-300 hover:bg-gray-100 rounded transition-colors">
                  Schedule Interview
                </button>
                <button className="px-3 py-1.5 text-sm font-semibold text-gray-700 border border-gray-300 hover:bg-gray-100 rounded transition-colors">
                  Send Message
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">
          {error}
        </div>
      )}
    </div>
  )
}
