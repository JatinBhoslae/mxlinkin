'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark, Search, Edit2, Trash2, Play, Bell, BellOff } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

interface SavedSearch {
  id: string,
  name: string,
  query: string,
  filters: {
    location?: string
    jobType?: string[]
    experienceLevel?: string[]
    salary?: string
    datePosted?: string
  },
  notifications: boolean,
  resultCount: number,
  newResults: number,
  lastRun: string,
  createdDate: string
}

export function SavedSearchesClient() {
  const router = useRouter()
  const [searches, setSearches] = useState<SavedSearch[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingDeleteSearchId, setPendingDeleteSearchId] = useState<string | null>(null)

  useEffect(() => {
    const fetchSearches = async () => {
      await new Promise(resolve => setTimeout(resolve, 800))
      setSearches([
        {
          id: '1',
          name: 'Senior Software Engineer - Remote',
          query: 'senior software engineer',
          filters: {
            location: 'United States',
            jobType: ['Full-time'],
            experienceLevel: ['Mid-Senior level', 'Director'],
            salary: '$150k-$200k',
            datePosted: 'Past week'
          },
          notifications: true,
          resultCount: 234,
          newResults: 12,
          lastRun: '2h ago',
          createdDate: '2 weeks ago'
        }, {
          id: '2',
          name: 'Product Manager - Tech',
          query: 'product manager',
          filters: {
            location: 'San Francisco Bay Area',
            jobType: ['Full-time'],
            experienceLevel: ['Mid-Senior level'],
            salary: '$140k-$180k'
          },
          notifications: true,
          resultCount: 187,
          newResults: 8,
          lastRun: '5h ago',
          createdDate: '1 month ago'
        }, {
          id: '3',
          name: 'UX Designer - Contract',
          query: 'UX designer',
          filters: {
            location: 'Remote',
            jobType: ['Contract', 'Freelance'],
            experienceLevel: ['Associate', 'Mid-Senior level']
          },
          notifications: false,
          resultCount: 98,
          newResults: 0,
          lastRun: '1d ago',
          createdDate: '3 days ago'
        }, {
          id: '4',
          name: 'DevOps Engineer',
          query: 'DevOps engineer AWS',
          filters: {
            location: 'Seattle, WA',
            jobType: ['Full-time'],
            experienceLevel: ['Mid-Senior level'],
            salary: '$130k-$170k',
            datePosted: 'Past month'
          },
          notifications: true,
          resultCount: 156,
          newResults: 5,
          lastRun: '3h ago',
          createdDate: '1 week ago'
        }, {
          id: '5',
          name: 'Data Scientist - ML/AI',
          query: 'data scientist machine learning',
          filters: {
            location: 'New York, NY',
            jobType: ['Full-time'],
            experienceLevel: ['Mid-Senior level', 'Director'],
            salary: '$150k+',
            datePosted: 'Past week'
          },
          notifications: false,
          resultCount: 201,
          newResults: 0,
          lastRun: '6h ago',
          createdDate: '5 days ago'
        }
      ])
      setLoading(false)
    }

    fetchSearches()
  }, [])

  const handleRunSearch = (search: SavedSearch) => {
    router.push('/search/advanced')
  }

  const handleToggleNotifications = (id: string) => {
    setSearches(searches.map(search =>
      search.id === id ? { ...search, notifications: !search.notifications } : search
    ))
  }

  const handleDeleteSearch = (id: string) => {
    setSearches(searches.filter(search => search.id !== id))
  }

  const handleEditSearch = (id: string) => {
    router.push('/search/advanced')
  }

  const totalNewResults = searches.reduce((sum, search) => sum + search.newResults, 0)

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-1/3"></div>
          <div className="h-32 bg-gray-300 rounded"></div>
          <div className="h-32 bg-gray-300 rounded"></div>
          <div className="h-32 bg-gray-300 rounded"></div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Bookmark className="w-8 h-8 text-blue-700" />
          Saved Searches
        </h1>
        <p className="text-gray-600">
          Manage and run your saved job searches
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Total Searches</p>
              <p className="text-3xl font-bold text-gray-900">{searches.length}</p>
            </div>
            <Bookmark className="w-12 h-12 text-blue-100 bg-blue-50 p-2 rounded-lg" />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">New Results</p>
              <p className="text-3xl font-bold text-gray-900">{totalNewResults}</p>
            </div>
            <Search className="w-12 h-12 text-green-100 bg-green-50 p-2 rounded-lg" />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Active Alerts</p>
              <p className="text-3xl font-bold text-gray-900">
                {searches.filter(s => s.notifications).length}
              </p>
            </div>
            <Bell className="w-12 h-12 text-orange-100 bg-orange-50 p-2 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Saved Searches List */}
      {searches.length > 0 ? (
        <div className="space-y-4">
          {searches.map(search => (
            <div key={search.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-gray-900">{search.name}</h3>
                    {search.newResults > 0 && (
                      <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                        {search.newResults} new
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 mb-3">
                    <span className="font-semibold">Query:</span> "{search.query}"
                  </p>
                  
                  {/* Filters */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {search.filters.location && (
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                        📍 {search.filters.location}
                      </span>
                    )}
                    {search.filters.jobType && search.filters.jobType.map(type => (
                      <span key={type} className="px-3 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                        💼 {type}
                      </span>
                    ))}
                    {search.filters.salary && (
                      <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                        💰 {search.filters.salary}
                      </span>
                    )}
                    {search.filters.datePosted && (
                      <span className="px-3 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">
                        📅 {search.filters.datePosted}
                      </span>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span>{search.resultCount} total results</span>
                    <span>•</span>
                    <span>Last run {search.lastRun}</span>
                    <span>•</span>
                    <span>Created {search.createdDate}</span>
                  </div>
                </div>

                {/* Notification Badge */}
                {search.notifications && (
                  <div className="flex-shrink-0 ml-4">
                    <div className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full flex items-center gap-1">
                      <Bell className="w-3 h-3" />
                      Alerts ON
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleRunSearch(search)}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Run Search
                </button>
                <button
                  onClick={() => handleEditSearch(search.id)}
                  className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleToggleNotifications(search.id)}
                  className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2"
                >
                  {search.notifications ? (
                    <>
                      <BellOff className="w-4 h-4" />
                      Mute
                    </>
                  ) : (
                    <>
                      <Bell className="w-4 h-4" />
                      Notify
                    </>
                  )}
                </button>
                <button
                  onClick={() => setPendingDeleteSearchId(search.id)}
                  className="px-4 py-2 border border-red-300 text-red-600 rounded-lg font-semibold hover:bg-red-50 transition flex items-center gap-2 ml-auto"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Bookmark className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            No saved searches yet
          </h3>
          <p className="text-gray-600 mb-6">
            Save your searches to quickly access them later and get notified of new results
          </p>
          <button
            onClick={() => router.push('/search/advanced')}
            className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition inline-flex items-center gap-2"
          >
            <Search className="w-5 h-5" />
            Create Advanced Search
          </button>
        </div>
      )}

      <Modal
        isOpen={!!pendingDeleteSearchId}
        onClose={() => setPendingDeleteSearchId(null)}
        title="Delete saved search?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This saved search and its alert preferences will be removed.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteSearchId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!pendingDeleteSearchId) return
              const searchId = pendingDeleteSearchId
              setPendingDeleteSearchId(null)
              handleDeleteSearch(searchId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </main>
  )
}
