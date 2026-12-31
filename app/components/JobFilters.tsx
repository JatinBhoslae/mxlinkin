'use client'

import React, { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import type { JobFilterOptions } from '@/lib/jobs-utils'

interface JobFiltersProps {
  onFiltersChange: (filters: JobFilterOptions) => void
  isOpen?: boolean
  onToggle?: () => void
}

export default function JobFilters({
  onFiltersChange,
  isOpen = true,
  onToggle
}: JobFiltersProps) {
  const [filters, setFilters] = useState<JobFilterOptions>({})
  const [expanded, setExpanded] = useState(isOpen)

  const handleFilterChange = (key: keyof JobFilterOptions, value: any) => {
    const updated = { ...filters, [key]: value }
    setFilters(updated)
    onFiltersChange(updated)
  }

  const handleReset = () => {
    setFilters({})
    onFiltersChange({})
  }

  const toggleExpand = () => {
    const newExpanded = !expanded
    setExpanded(newExpanded)
    onToggle?.()
  }

  const activeFilterCount = Object.values(filters).filter(v => v !== undefined && v !== '').length

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">,
      {/* Header */}
      <div
        className="p-4 cursor-pointer hover:bg-gray-50 flex justify-between items-center"
        onClick={toggleExpand}
      >
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          Filters,
          {activeFilterCount > 0 && (
            <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-full">,
              {activeFilterCount}
            </span>
          )}
        </h3>
        <ChevronDown
          size={20}
          className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      </div>

      {/* Content */}, {expanded && (
        <div className="border-t border-gray-200 p-4 space-y-4">,
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Keywords
            </label>
            <input
              type="text"
              placeholder="Job title, company, skills..."
              value={filters.searchQuery || ''}
              onChange={e => handleFilterChange('searchQuery', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location
            </label>
            <input
              type="text"
              placeholder="City, country, or 'Remote'"
              value={filters.location || ''}
              onChange={e => handleFilterChange('location', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Employment Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Employment Type
            </label>
            <select
              value={filters.employmentType || ''}
              onChange={e => handleFilterChange('employmentType', e.target.value || undefined)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Any</option>
              <option value="FULL_TIME">Full-time</option>
              <option value="PART_TIME">Part-time</option>
              <option value="CONTRACT">Contract</option>
              <option value="INTERNSHIP">Internship</option>
            </select>
          </div>

          {/* Job Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Work Arrangement
            </label>
            <select
              value={filters.jobType || ''}
              onChange={e => handleFilterChange('jobType', e.target.value || undefined)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Any</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">On-site</option>
            </select>
          </div>

          {/* Date Posted */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Posted
            </label>
            <select
              value={filters.datePosted || 'anytime'}
              onChange={e => handleFilterChange('datePosted', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="anytime">Any time</option>
              <option value="last7days">Last 7 days</option>
              <option value="last30days">Last 30 days</option>
            </select>
          </div>

          {/* Salary Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salary Range (Annual)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                value={filters.salaryMin || ''}
                onChange={e =>
                  handleFilterChange('salaryMin', e.target.value ? parseInt(e.target.value) : undefined)
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="number"
                placeholder="Max"
                value={filters.salaryMax || ''}
                onChange={e =>
                  handleFilterChange('salaryMax', e.target.value ? parseInt(e.target.value) : undefined)
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Experience Level */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Experience Level
            </label>
            <select
              value={filters.experience || ''}
              onChange={e => handleFilterChange('experience', e.target.value || undefined)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Any level</option>
              <option value="entry">Entry level</option>
              <option value="mid">Mid-level</option>
              <option value="senior">Senior</option>
              <option value="executive">Executive</option>
            </select>
          </div>

          {/* Remote checkbox */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="remote"
              checked={filters.remote || false}
              onChange={e => handleFilterChange('remote', e.target.checked || undefined)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="remote" className="text-sm text-gray-700">
              Remote jobs only
            </label>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleReset}
              className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
