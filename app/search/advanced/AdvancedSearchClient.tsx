'use client'

import { useState } from 'react'
import { Search, MapPin, Briefcase, Building2, DollarSign, Calendar, BookmarkPlus, X } from 'lucide-react'

interface SearchFilters {
  keywords: string,
  location: string,
  experienceLevel: string[],
  jobType: string[],
  industry: string[],
  companySize: string[],
  salaryRange: string,
  datePosted: string,
  remote: boolean
}

interface SearchResult {
  id: string,
  title: string,
  company: string,
  location: string,
  type: string,
  salary: string,
  postedDays: number,
  remote: boolean,
  description: string,
  applicants: number
}

export function AdvancedSearchClient() {
  const [filters, setFilters] = useState<SearchFilters>({
    keywords: '',
    location: '',
    experienceLevel: [],
    jobType: [],
    industry: [],
    companySize: [],
    salaryRange: '',
    datePosted: '',
    remote: false
  })
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [savingSearch, setSavingSearch] = useState(false)

  const experienceLevels = ['Internship', 'Entry level', 'Associate', 'Mid-Senior level', 'Director', 'Executive']
  const jobTypes = ['Full-time', 'Part-time', 'Contract', 'Temporary', 'Volunteer', 'Internship']
  const industries = ['Technology', 'Finance', 'Healthcare', 'Education', 'Marketing', 'Sales', 'Engineering', 'Design', 'Operations', 'Human Resources']
  const companySizes = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001+']
  const salaryRanges = ['Any', '$0-$50k', '$50k-$75k', '$75k-$100k', '$100k-$150k', '$150k-$200k', '$200k+']
  const dateOptions = ['Any time', 'Past 24 hours', 'Past week', 'Past month']

  const mockResults: SearchResult[] = [
    {
      id: '1',
      title: 'Senior Full Stack Engineer',
      company: 'Google',
      location: 'Mountain View, CA',
      type: 'Full-time',
      salary: '$150k-$200k',
      postedDays: 2,
      remote: true,
      description: 'Looking for an experienced full stack engineer to join our team...',
      applicants: 87
    }, {
      id: '2',
      title: 'Product Manager',
      company: 'Meta',
      location: 'Menlo Park, CA',
      type: 'Full-time',
      salary: '$140k-$180k',
      postedDays: 5,
      remote: true,
      description: 'Lead product strategy and execution for our social features...',
      applicants: 124
    }, {
      id: '3',
      title: 'UX Designer',
      company: 'Apple',
      location: 'Cupertino, CA',
      type: 'Full-time',
      salary: '$120k-$160k',
      postedDays: 3,
      remote: false,
      description: 'Design intuitive user experiences for our product ecosystem...',
      applicants: 56 
    }, {
      id: '4',
      title: 'Software Engineering Intern',
      company: 'Microsoft',
      location: 'Redmond, WA',
      type: 'Internship',
      salary: '$40k-$50k',
      postedDays: 1,
      remote: true,
      description: 'Join our engineering team for a summer internship...',
      applicants: 234 
    }, {
      id: '5',
      title: 'DevOps Engineer',
      company: 'Amazon',
      location: 'Seattle, WA',
      type: 'Full-time',
      salary: '$130k-$170k',
      postedDays: 7,
      remote: true,
      description: 'Build and maintain cloud infrastructure at scale...',
      applicants: 67
    }
  ]

  const handleSearch = async () => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 1000))
    setResults(mockResults)
    setLoading(false)
  }

  const handleSaveSearch = async () => {
    setSavingSearch(true)
    await new Promise(resolve => setTimeout(resolve, 800))
    alert('Search saved successfully!')
    setSavingSearch(false)
  }

  const toggleArrayFilter = (key: keyof SearchFilters, value: string) => {
    const current = filters[key] as string[]
    setFilters({
      ...filters,
      [key]: current.includes(value) 
        ? current.filter(v => v !== value)
        : [...current, value]
    })
  }

  const clearFilters = () => {
    setFilters({
      keywords: '',
      location: '',
      experienceLevel: [],
      jobType: [],
      industry: [],
      companySize: [],
      salaryRange: '',
      datePosted: '',
      remote: false
    })
    setResults([])
  }

  const activeFiltersCount = 
    (filters.keywords ? 1 : 0) +
    (filters.location ? 1 : 0) +
    filters.experienceLevel.length +
    filters.jobType.length +
    filters.industry.length +
    filters.companySize.length +
    (filters.salaryRange ? 1 : 0) +
    (filters.datePosted ? 1 : 0) +
    (filters.remote ? 1 : 0)

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Search className="w-8 h-8 text-blue-700" />
          Advanced Search
        </h1>
        <p className="text-gray-600">Find exactly what you're looking for with powerful filters</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-bold text-gray-900">Filters</h2>
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-700 hover:underline flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  Clear ({activeFiltersCount})
                </button>
              )}
            </div>

            {/* Keywords */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Keywords
              </label>
              <input
                type="text"
                value={filters.keywords}
                onChange={(e) => setFilters({ ...filters, keywords: e.target.value })}
                placeholder="Job title, skills, company"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Location */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Location
              </label>
              <input
                type="text"
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                placeholder="City, state, or country"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Remote */}
            <label className="flex items-center gap-2 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.remote}
                onChange={(e) => setFilters({ ...filters, remote: e.target.checked })}
                className="w-4 h-4 text-blue-700 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-semibold text-gray-900">Remote only</span>
            </label>

            {/* Experience Level */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Experience Level
              </label>
              <div className="space-y-2">
                {experienceLevels.map(level => (
                  <label key={level} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.experienceLevel.includes(level)}
                      onChange={() => toggleArrayFilter('experienceLevel', level)}
                      className="w-4 h-4 text-blue-700 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-900">{level}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Job Type */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Briefcase className="w-4 h-4" />
                Job Type
              </label>
              <div className="space-y-2">
                {jobTypes.map(type => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.jobType.includes(type)}
                      onChange={() => toggleArrayFilter('jobType', type)}
                      className="w-4 h-4 text-blue-700 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-900">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Industry */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Industry
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {industries.map(industry => (
                  <label key={industry} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.industry.includes(industry)}
                      onChange={() => toggleArrayFilter('industry', industry)}
                      className="w-4 h-4 text-blue-700 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-900">{industry}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Company Size */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Company Size
              </label>
              <div className="space-y-2">
                {companySizes.map(size => (
                  <label key={size} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.companySize.includes(size)}
                      onChange={() => toggleArrayFilter('companySize', size)}
                      className="w-4 h-4 text-blue-700 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-900">{size} employees</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Salary Range */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Salary Range
              </label>
              <select
                value={filters.salaryRange}
                onChange={(e) => setFilters({ ...filters, salaryRange: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm focus:ring-2 focus:ring-blue-500"
              >
                {salaryRanges.map(range => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
            </div>

            {/* Date Posted */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Date Posted
              </label>
              <select
                value={filters.datePosted}
                onChange={(e) => setFilters({ ...filters, datePosted: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm focus:ring-2 focus:ring-blue-500"
              >
                {dateOptions.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            {/* Action Buttons */}
            <button
              onClick={handleSearch}
              disabled={loading}
              className="w-full px-4 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg font-semibold transition mb-3"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
            <button
              onClick={handleSaveSearch}
              disabled={savingSearch || activeFiltersCount === 0}
              className="w-full px-4 py-3 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center justify-center gap-2"
            >
              <BookmarkPlus className="w-4 h-4" />
              {savingSearch ? 'Saving...' : 'Save Search'}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-3">
          {results.length > 0 ? (
            <>
              <div className="mb-6 flex items-center justify-between">
                <p className="text-gray-900 font-semibold">
                  {results.length} results found
                </p>
              </div>
              <div className="space-y-4">
                {results.map(result => (
                  <div key={result.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-blue-700 mb-1 hover:underline cursor-pointer">
                          {result.title}
                        </h3>
                        <p className="text-gray-900 font-semibold mb-1">{result.company}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {result.location}
                          </span>
                          <span>•</span>
                          <span>{result.type}</span>
                          {result.remote && (
                            <>
                              <span>•</span>
                              <span className="text-green-600">Remote</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-sm text-gray-600">
                        {result.postedDays}d ago
                      </span>
                    </div>
                    <p className="text-gray-700 mb-4 line-clamp-2">
                      {result.description}
                    </p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-green-700 font-semibold flex items-center gap-1">
                        <DollarSign className="w-4 h-4" />
                        {result.salary}
                      </span>
                      <span className="text-gray-600">
                        {result.applicants} applicants
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Set your filters and search
              </h3>
              <p className="text-gray-600">
                Use the filters on the left to narrow down your search and find exactly what you're looking for
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
