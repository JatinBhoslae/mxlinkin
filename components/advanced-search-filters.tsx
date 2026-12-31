'use client'

import { useState } from 'react'
import { Search, Filter, X, MapPin, Briefcase, GraduationCap, DollarSign } from 'lucide-react'

interface SearchFilters {
  keywords: string
  location: string
  experienceLevel: string[]
  jobType: string[]
  salary: { min: number; max: number }
  education: string[]
  skills: string[]
  companySize: string[]
  industry: string[]
}

export function AdvancedSearchFilters({ onSearch }: { onSearch: (filters: SearchFilters) => void }) {
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({
    keywords: '',
    location: '',
    experienceLevel: [],
    jobType: [],
    salary: { min: 0, max: 500000 },
    education: [],
    skills: [],
    companySize: [],
    industry: [],
  })

  const handleApply = () => {
    onSearch(filters)
    setShowFilters(false)
  }

  const handleReset = () => {
    setFilters({
      keywords: '',
      location: '',
      experienceLevel: [],
      jobType: [],
      salary: { min: 0, max: 500000 },
      education: [],
      skills: [],
      companySize: [],
      industry: [],
    })
  }

  const toggleFilter = (category: keyof SearchFilters, value: string) => {
    const current = filters[category] as string[]
    setFilters({
      ...filters,
      [category]: current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    })
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
      <div className="p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={filters.keywords}
              onChange={(e) => setFilters({ ...filters, keywords: e.target.value })}
              placeholder="Search by title, skills, or company..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2 font-medium"
          >
            <Filter className="w-5 h-5" />
            Filters
            {Object.values(filters).some((v) => (Array.isArray(v) ? v.length > 0 : v)) && (
              <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                !
              </span>
            )}
          </button>
          <button
            onClick={handleApply}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Search
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="border-t border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Advanced Filters</h3>
            <button
              onClick={() => setShowFilters(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Location */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                <MapPin className="w-4 h-4" />
                Location
              </label>
              <input
                type="text"
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                placeholder="City, state, or remote"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Experience Level */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                <Briefcase className="w-4 h-4" />
                Experience Level
              </label>
              <div className="space-y-2">
                {['Entry Level', 'Mid Level', 'Senior', 'Executive'].map((level) => (
                  <label key={level} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.experienceLevel.includes(level)}
                      onChange={() => toggleFilter('experienceLevel', level)}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm text-gray-700">{level}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Job Type */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-3 block">Job Type</label>
              <div className="space-y-2">
                {['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship'].map((type) => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.jobType.includes(type)}
                      onChange={() => toggleFilter('jobType', type)}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm text-gray-700">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Education */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                <GraduationCap className="w-4 h-4" />
                Education
              </label>
              <div className="space-y-2">
                {['High School', 'Associate', 'Bachelor', 'Master', 'PhD'].map((edu) => (
                  <label key={edu} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.education.includes(edu)}
                      onChange={() => toggleFilter('education', edu)}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm text-gray-700">{edu}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Salary Range */}
            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                <DollarSign className="w-4 h-4" />
                Salary Range
              </label>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <input
                    type="number"
                    value={filters.salary.min}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        salary: { ...filters.salary, min: parseInt(e.target.value) || 0 },
                      })
                    }
                    placeholder="Min"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <span className="text-gray-500">to</span>
                <div className="flex-1">
                  <input
                    type="number"
                    value={filters.salary.max}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        salary: { ...filters.salary, max: parseInt(e.target.value) || 500000 },
                      })
                    }
                    placeholder="Max"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Company Size */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-3 block">Company Size</label>
              <div className="space-y-2">
                {['1-10', '11-50', '51-200', '201-500', '500+'].map((size) => (
                  <label key={size} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.companySize.includes(size)}
                      onChange={() => toggleFilter('companySize', size)}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-sm text-gray-700">{size} employees</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
            <button
              onClick={handleReset}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Reset All
            </button>
            <button
              onClick={handleApply}
              className="flex-1 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
