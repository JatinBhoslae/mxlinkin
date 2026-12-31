'use client'

import { useState } from 'react'
import {
  useSkills,
  useEndorsements,
  useSkillRecommendations,
  useSkillBadges,
  useSkillInsights
} from '@/app/hooks/useSkills'
import {
  sortSkills,
  filterSkills,
  getCategoryDisplay,
  getSkillLevelDisplay,
  formatEndorsementCount,
  calculateSkillStrength,
  groupSkillsByCategory
} from '@/lib/skills-utils'
import {
  Award,
  TrendingUp,
  Users,
  Plus,
  Star,
  CheckCircle,
  AlertCircle,
  BarChart3,
  Search,
  Filter,
  Share2,
  Target
} from 'lucide-react'

export default function SkillsDashboard() {
  const [activeTab, setActiveTab] = useState<'skills' | 'endorsements' | 'assessments' | 'insights'>('skills')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  
  const { skills, loading: skillsLoading, addSkill, toggleFeatured } = useSkills()
  const { endorsements, loading: endorsementsLoading } = useEndorsements()
  const { recommendations, dismissRecommendation } = useSkillRecommendations()
  const { badges } = useSkillBadges()
  const { insights } = useSkillInsights()

  const [showAddSkill, setShowAddSkill] = useState(false)

  // Filter and sort skills
  const filteredSkills = filterSkills(skills, {
    search: searchTerm,
    categories: selectedCategory !== 'all' ? [selectedCategory as any] : undefined
  })

  const sortedSkills = sortSkills(filteredSkills, 'featured')
  const groupedSkills = groupSkillsByCategory(sortedSkills)

  // Get stats
  const totalSkills = skills.length
  const totalEndorsements = skills.reduce((sum, skill) => sum + skill.endorsementCount, 0)
  const assessedSkills = skills.filter((s) => s.assessmentCompleted).length
  const verifiedSkills = skills.filter((s) => s.verified).length

  if (skillsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto p-6">,
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Skills & Endorsements</h1>
            <p className="text-gray-600">
              Showcase your expertise and get endorsed by your network
            </p>
          </div>
          <button
            onClick={() => setShowAddSkill(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Add Skill
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Total Skills</span>
              <Target className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{totalSkills}</div>
          </div>

          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Endorsements</span>
              <Users className="w-4 h-4 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{totalEndorsements}</div>
          </div>

          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Assessed</span>
              <CheckCircle className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{assessedSkills}</div>
          </div>

          <div className="p-4 bg-yellow-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Verified</span>
              <Award className="w-4 h-4 text-yellow-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{verifiedSkills}</div>
          </div>
        </div>
      </div>

      {/* Skill Recommendations */}, {recommendations.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Recommended Skills to Add
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">,
            {recommendations.slice(0, 4).map((rec) => (
              <div
                key={rec.id}
                className="flex items-start justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-gray-900">{rec.skillName}</h4>
                    <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">,
                      {rec.priority}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{rec.reason}</p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    Add
                  </button>
                  <button
                    onClick={() => dismissRecommendation(rec.id)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}, {/* Badges */}, {badges.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Your Skill Badges
          </h3>
          <div className="flex gap-4 overflow-x-auto pb-2">,
            {badges.map((badge) => (
              <div
                key={badge.id}
                className="flex-shrink-0 p-4 border border-gray-200 rounded-lg text-center min-w-[160px]"
              >
                <Award className="w-12 h-12 text-yellow-500 mx-auto mb-2" />
                <h4 className="font-medium text-gray-900 text-sm mb-1">,
                  {badge.badgeName}
                </h4>
                <p className="text-xs text-gray-500">{badge.skillName}</p>,
                {badge.verified && (
                  <div className="mt-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mx-auto" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}, {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('skills')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'skills'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All Skills ({totalSkills})
            </button>
            <button
              onClick={() => setActiveTab('endorsements')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'endorsements'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Endorsements ({endorsements.length})
            </button>
            <button
              onClick={() => setActiveTab('assessments')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'assessments'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Assessments
            </button>
            <button
              onClick={() => setActiveTab('insights')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'insights'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Insights
            </button>
          </nav>
        </div>

        <div className="p-6">,
          {activeTab === 'skills' && (
            <div className="space-y-6">,
              {/* Search and Filter */}
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search skills..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Categories</option>
                  <option value="TECHNICAL">Technical Skills</option>
                  <option value="SOFT_SKILLS">Soft Skills</option>
                  <option value="LANGUAGES">Languages</option>
                  <option value="TOOLS">Tools & Technologies</option>
                  <option value="CERTIFICATIONS">Certifications</option>
                  <option value="INDUSTRY_KNOWLEDGE">Industry Knowledge</option>
                </select>
              </div>

              {/* Skills by Category */}, {Object.entries(groupedSkills).map(([category, categorySkills]) => {
                if (categorySkills.length === 0) return null

                return (
                  <div key={category}>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">,
                      {getCategoryDisplay(category as any)}
                    </h3>
                    <div className="grid gap-3">,
                      {categorySkills.map((skill) => {
                        const strength = calculateSkillStrength(skill)
                        const levelDisplay = skill.level
                          ? getSkillLevelDisplay(skill.level)
                          : null

                        return (
                          <div
                            key={skill.id}
                            className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium text-gray-900">,
                                    {skill.name}
                                  </h4>,
                                  {skill.featured && (
                                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                  )}, {skill.verified && (
                                    <CheckCircle className="w-4 h-4 text-blue-600" />
                                  )}, {skill.assessmentCompleted && (
                                    <Award className="w-4 h-4 text-purple-600" />
                                  )}
                                </div>
                                {levelDisplay && (
                                  <span
                                    className={`inline-block text-xs px-2 py-0.5 rounded ${levelDisplay.color}`}
                                  >
                                    {levelDisplay.icon} {levelDisplay.label}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => toggleFeatured(skill.id)}
                                  className="text-gray-400 hover:text-yellow-600"
                                  title="Toggle featured"
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      skill.featured ? 'fill-yellow-500 text-yellow-500' : ''
                                    }`}
                                  />
                                </button>
                                <button className="text-gray-400 hover:text-gray-600">
                                  <Share2 className="w-5 h-5" />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-2">,
                              {/* Endorsement count */}
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600">,
                                  {formatEndorsementCount(skill.endorsementCount)}
                                </span>,
                                {skill.assessmentCompleted && skill.assessmentScore && (
                                  <span className="text-purple-600 font-medium">,
                                    Assessment: {skill.assessmentScore}%
                                  </span>
                                )}
                              </div>

                              {/* Skill strength bar */}
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs text-gray-500">
                                    Skill Strength
                                  </span>
                                  <span className="text-xs font-medium text-gray-900">
                                    {strength}/100
                                  </span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div
                                    className="bg-blue-600 h-2 rounded-full"
                                    style={{ width: `${strength}%` }}
                                  />
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="flex gap-2 pt-2">
                                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                                  Get endorsements
                                </button>
                                {!skill.assessmentCompleted && (
                                  <button className="text-sm text-purple-600 hover:text-purple-700 font-medium">
                                    Take assessment
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}, {activeTab === 'endorsements' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Recent Endorsements
                </h3>
                <button className="text-blue-600 hover:text-blue-700 font-medium">
                  Request endorsements
                </button>
              </div>

              {endorsementsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : endorsements.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No endorsements yet</p>
                  <button className="text-blue-600 hover:text-blue-700 font-medium">
                    Ask for endorsements
                  </button>
                </div>
              ) : (
                <div className="space-y-3">,
                  {endorsements.map((endorsement) => (
                    <div
                      key={endorsement.id}
                      className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex-shrink-0 w-12 h-12 bg-gray-200 rounded-full"></div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-gray-900">,
                            {endorsement.endorserName}
                          </h4>,
                          {endorsement.relationship && (
                            <span className="text-xs text-gray-500">
                              • {endorsement.relationship}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mb-1">
                          Endorsed you for <span className="font-medium">{endorsement.skillName}</span>
                        </p>,
                        {endorsement.message && (
                          <p className="text-sm text-gray-700 mt-2 p-2 bg-gray-50 rounded">
                            "{endorsement.message}"
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-2">,
                          {new Date(endorsement.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}, {activeTab === 'assessments' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Skill Assessments
              </h3>
              <div className="grid gap-4">,
                {skills
                  .filter((s) => s.assessmentCompleted)
                  .map((skill) => (
                    <div
                      key={skill.id}
                      className="p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">,
                            {skill.name}
                          </h4>,
                          {skill.assessmentDate && (
                            <p className="text-sm text-gray-500">
                              Completed {new Date(skill.assessmentDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-purple-600">,
                            {skill.assessmentScore}%
                          </div>,
                          {skill.verified && (
                            <CheckCircle className="w-5 h-5 text-green-600 ml-auto mt-1" />
                          )}
                        </div>
                      </div>
                      <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                        Share credential
                      </button>
                    </div>
                  ))}, {skills
                  .filter((s) => !s.assessmentCompleted)
                  .slice(0, 3)
                  .map((skill) => (
                    <div
                      key={skill.id}
                      className="p-4 border border-dashed border-gray-300 rounded-lg"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">,
                            {skill.name}
                          </h4>
                          <p className="text-sm text-gray-600">
                            Take assessment to verify your skills
                          </p>
                        </div>
                        <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium">
                          Start Assessment
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}, {activeTab === 'insights' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Skill Insights & Trends
              </h3>,
              {insights.length === 0 ? (
                <div className="text-center py-12">
                  <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No insights available yet</p>
                </div>
              ) : (
                <div className="grid gap-4">,
                  {insights.map((insight) => (
                    <div
                      key={insight.skillId}
                      className="p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-1">,
                            {insight.skillName}
                          </h4>
                          <div className="flex items-center gap-2 text-sm">
                            <TrendingUp
                              className={`w-4 h-4 ${
                                insight.demandTrend === 'RISING'
                                  ? 'text-green-600'
                                  : insight.demandTrend === 'DECLINING'
                                  ? 'text-red-600'
                                  : 'text-blue-600'
                              }`}
                            />
                            <span className="text-gray-600">,
                              {insight.demandTrend === 'RISING' && 'Rising demand'}, {insight.demandTrend === 'STABLE' && 'Stable demand'}, {insight.demandTrend === 'DECLINING' && 'Declining demand'}, {' • '}, {insight.jobOpenings.toLocaleString()} job openings
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">,
                        {insight.averageSalary && (
                          <div>
                            <span className="text-gray-600">Avg. Salary:</span>
                            <span className="font-medium text-gray-900 ml-1">
                              ${insight.averageSalary.toLocaleString()}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="text-gray-600">Learning Resources:</span>
                          <span className="font-medium text-gray-900 ml-1">,
                            {insight.learningResources}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
