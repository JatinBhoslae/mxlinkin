/**
 * GroupList Component
 * Displays a list/grid of groups with filtering and search
 */

'use client'

import { useState } from 'react'
import { Search, Filter, TrendingUp } from 'lucide-react'
import GroupCard from './GroupCard'
import { useGroups } from '@/app/hooks/useGroups'

export interface GroupListProps {
  /** Initial filter to apply */
  initialFilter?: 'all' | 'my-groups' | 'suggested'
  /** Maximum number of groups to display */
  limit?: number
  /** Callback when a group is clicked */
  onGroupClick?: (groupId: string) => void
}

export default function GroupList({
  initialFilter = 'all',
  limit = 20,
  onGroupClick
}: GroupListProps) {
  const [filter, setFilter] = useState<'all' | 'my-groups' | 'suggested'>(initialFilter)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const { groups, loading, error, joinGroup } = useGroups({ filter, limit })

  const filteredGroups = groups.filter(
    group =>
      group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      group.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (group.tags && group.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
  )

  const handleJoinGroup = async (groupId: string) => {
    try {
      await joinGroup(groupId)
    } catch (err) {
      console.error('Failed to join group:', err)
    }
  }

  const handleGroupClick = (groupId: string) => {
    if (onGroupClick) {
      onGroupClick(groupId)
    }
  }

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Groups</h2>
        <button
          onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
          className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50"
        >
          {viewMode === 'grid' ? 'List View' : 'Grid View'}
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2 p-3 border rounded-lg bg-white">
        <Search className="w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search groups..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="flex-1 outline-none text-sm"
        />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-full text-sm whitespace-nowrap ${
            filter === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All Groups
        </button>
        <button
          onClick={() => setFilter('my-groups')}
          className={`px-4 py-2 rounded-full text-sm whitespace-nowrap ${
            filter === 'my-groups'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          My Groups
        </button>
        <button
          onClick={() => setFilter('suggested')}
          className={`px-4 py-2 rounded-full text-sm flex items-center gap-1 whitespace-nowrap ${
            filter === 'suggested'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Suggested
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-lg">
          {error}
        </div>
      )}
      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      )}
      {/* Groups Grid/List */}
      {!loading && filteredGroups.length > 0 && (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'space-y-4'
          }
        >
          {filteredGroups.map(group => (
            <GroupCard
              key={group.id}
              group={group}
              onJoin={() => handleJoinGroup(group.id)}
              onView={() => handleGroupClick(group.id)}
              isMember={filter === 'my-groups'}
            />
          ))}
        </div>
      )}
      {/* Empty State */}
      {!loading && filteredGroups.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Filter className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No groups found</h3>
          <p className="text-gray-600">
            {searchQuery
              ? 'Try adjusting your search query'
              : 'No groups match the selected filter'}
          </p>
        </div>
      )}
      {/* Results Count */}
      {!loading && filteredGroups.length > 0 && (
        <div className="text-sm text-gray-600 text-center">
          Showing {filteredGroups.length} of {groups.length} groups
        </div>
      )}
    </div>
  )
}
