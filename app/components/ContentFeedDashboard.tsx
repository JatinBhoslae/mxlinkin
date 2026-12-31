'use client'

import React, { useState } from 'react'
import {
  Search,
  Flame,
  TrendingUp,
  Sparkles,
  Filter,
  Grid,
  List,
  Settings,
  Bookmark,
  Share2,
  ThumbsUp,
  MessageCircle,
  Hash,
  User,
  Building2,
  Zap
} from 'lucide-react'
import {
  usePersonalizedFeed,
  useTrendingTopics,
  useDiscoverySuggestions,
  useSearchContent,
  useUserInterests,
  useFeedEngagement,
  useHashtagExplorer,
  useFeedPreferences
} from '@/app/hooks/useContentDiscovery'
import { formatTrendingDisplay } from '@/lib/feed-utils'

/**
 * Main Content Feed Discovery Dashboard
 */
export default function ContentFeedDashboard() {
  const [activeTab, setActiveTab] = useState<'feed' | 'discover' | 'trending' | 'preferences'>(
    'feed'
  )
  const [viewMode, setViewMode] = useState<'compact' | 'expanded'>('expanded')

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100'>,
      {/* Header */}
      <header className='sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between'>
          <div>
            <h1 className='text-2xl font-bold text-gray-900'>MXLinkin Feed</h1>
            <p className='text-sm text-gray-600'>Smart content discovery and personalization</p>
          </div>
          <div className='flex gap-2'>
            <button
              onClick={() => setViewMode(viewMode === 'compact' ? 'expanded' : 'compact')}
              className='p-2 hover:bg-gray-100 rounded-lg'
              title='Toggle view mode'
            >,
              {viewMode === 'compact' ? (
                <Grid className='w-5 h-5 text-gray-600' />
              ) : (
                <List className='w-5 h-5 text-gray-600' />
              )}
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className='border-t border-gray-200 px-4 md:px-8'>
          <div className='max-w-7xl mx-auto flex gap-8 overflow-x-auto'>,
            {(['feed', 'discover', 'trending', 'preferences'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-all ${
                  activeTab === tab
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >,
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content Area */}
      <main className='max-w-7xl mx-auto px-4 md:px-8 py-8'>,
        {activeTab === 'feed' && <FeedTab viewMode={viewMode} />}, {activeTab === 'discover' && <DiscoverTab />}, {activeTab === 'trending' && <TrendingTab />}, {activeTab === 'preferences' && <PreferencesTab />}
      </main>
    </div>
  )
}

/**
 * Feed Tab with smart ranking and filtering
 */
function FeedTab({ viewMode }: { viewMode: 'compact' | 'expanded' }) {
  const { posts, loading, sortBy, filter, changeSortOrder, applyFilter, refreshFeed } = usePersonalizedFeed()
  const { trending } = useTrendingTopics()
  const { logEngagement } = useFeedEngagement()

  return (
    <div className='grid grid-cols-1 lg:grid-cols-4 gap-6'>,
      {/* Main Feed */}
      <div className='lg:col-span-3 space-y-4'>,
        {/* Controls */}
        <div className='bg-white rounded-lg border border-gray-200 p-4'>
          <div className='flex flex-wrap gap-3 items-center justify-between'>
            <div className='flex gap-2 flex-wrap'>
              <button
                onClick={() => changeSortOrder('RELEVANT')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  sortBy === 'RELEVANT'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Sparkles className='w-4 h-4 inline mr-1' />
                Relevant
              </button>
              <button
                onClick={() => changeSortOrder('LATEST')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  sortBy === 'LATEST'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Latest
              </button>
              <button
                onClick={() => changeSortOrder('TOP')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  sortBy === 'TOP' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Top
              </button>
              <button
                onClick={() => changeSortOrder('TRENDING')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  sortBy === 'TRENDING'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Flame className='w-4 h-4 inline mr-1' />
                Trending
              </button>
            </div>
            <button
              onClick={refreshFeed}
              className='px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg'
            >
              ↻
            </button>
          </div>
        </div>

        {/* Posts */}, {loading ? (
          <div className='bg-white rounded-lg border border-gray-200 p-12 text-center'>
            <p className='text-gray-600'>Loading your personalized feed...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className='bg-white rounded-lg border border-gray-200 p-12 text-center'>
            <p className='text-gray-600'>No posts to show. Follow more people or explore trending topics.</p>
          </div>
        ) : (
          <div className='space-y-4'>,
            {posts.map((post) => (
              <PostCard key={post.id} post={post} viewMode={viewMode} onEngagement={logEngagement} />
            ))}
          </div>
        )}
      </div>

      {/* Sidebar - Trending */}
      <div className='lg:col-span-1'>
        <TrendingSidebar trending={trending.slice(0, 5)} />
      </div>
    </div>
  )
}

/**
 * Post Card Component
 */
function PostCard({
  post,
  viewMode,
  onEngagement
}: {
  post: any,
  viewMode: 'compact' | 'expanded',
  onEngagement: (postId: string, type: string) => void
}) {
  const [liked, setLiked] = useState(post.liked || false)
  const [saved, setSaved] = useState(false)

  const handleLike = () => {
    setLiked(!liked)
    onEngagement(post.id, 'LIKE')
  }

  const handleSave = () => {
    setSaved(!saved)
    onEngagement(post.id, 'SAVE')
  }

  return (
    <div className='bg-white rounded-lg border border-gray-200 hover:border-gray-300 overflow-hidden transition-all'>,
      {/* Header */}
      <div className='p-4 border-b border-gray-100'>
        <div className='flex items-start justify-between'>
          <div className='flex gap-3 flex-1'>
            <div className='w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full' />
            <div className='flex-1'>
              <h3 className='font-semibold text-gray-900'>{post.author?.name}</h3>
              <p className='text-xs text-gray-600'>{post.author?.headline}</p>
              <p className='text-xs text-gray-500 mt-1'>2h ago</p>
            </div>
          </div>
          <button className='p-2 hover:bg-gray-100 rounded-lg'>
            <Zap className='w-5 h-5 text-gray-400' />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className='p-4'>
        <p className={`text-gray-900 ${viewMode === 'compact' ? 'line-clamp-3' : ''}`}>,
          {post.content}
        </p>

        {post.image && (
          <div className='mt-4 bg-gray-100 rounded-lg aspect-video overflow-hidden'>
            <img src={post.image} alt='Post content' className='w-full h-full object-cover' />
          </div>
        )}
      </div>

      {/* Engagement Stats */}
      <div className='px-4 py-2 border-t border-gray-100 text-xs text-gray-600 flex gap-4'>
        <span>{post.likeCount} likes</span>
        <span>{post.commentCount} comments</span>
        <span>{post.shareCount} shares</span>
      </div>

      {/* Actions */}
      <div className='px-4 py-3 border-t border-gray-100 flex items-center justify-between'>
        <button
          onClick={handleLike}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg transition-all ${
            liked
              ? 'text-red-600 bg-red-50'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <ThumbsUp className='w-4 h-4' />
          <span className='text-sm font-medium'>Like</span>
        </button>
        <button className='flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-all'>
          <MessageCircle className='w-4 h-4' />
          <span className='text-sm font-medium'>Comment</span>
        </button>
        <button className='flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-all'>
          <Share2 className='w-4 h-4' />
          <span className='text-sm font-medium'>Share</span>
        </button>
        <button
          onClick={handleSave}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg transition-all ${
            saved
              ? 'text-blue-600 bg-blue-50'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Bookmark className='w-4 h-4' />
          <span className='text-sm font-medium'>Save</span>
        </button>
      </div>
    </div>
  )
}

/**
 * Trending Sidebar Component
 */
function TrendingSidebar({ trending }: { trending: any[] }) {
  return (
    <div className='bg-white rounded-lg border border-gray-200 overflow-hidden sticky top-[180px]'>
      <div className='p-4 border-b border-gray-200'>
        <h3 className='font-bold text-gray-900 flex items-center gap-2'>
          <Flame className='w-5 h-5 text-orange-500' />
          Trending Now
        </h3>
      </div>
      <div className='divide-y divide-gray-200'>,
        {trending.map((item, idx) => {
          const display = formatTrendingDisplay(item)
          return (
            <button
              key={item.id}
              className='w-full p-3 hover:bg-gray-50 transition-all text-left'
            >
              <div className='flex items-start gap-2'>
                <span className='text-lg'>{display.icon}</span>
                <div className='flex-1 min-w-0'>
                  <p className='font-semibold text-gray-900 text-sm truncate'>{display.label}</p>
                  <p className='text-xs text-gray-600 truncate'>{display.subtitle}</p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Discover Tab
 */
function DiscoverTab() {
  const { suggestions, loading, followSuggestion } = useDiscoverySuggestions()
  const { searchQuery, handleSearchInput, clearSearch, search } = useSearchContent()

  return (
    <div className='space-y-6'>,
      {/* Search Bar */}
      <div className='bg-white rounded-lg border border-gray-200 p-4'>
        <div className='relative'>
          <Search className='absolute left-3 top-3 w-5 h-5 text-gray-400' />
          <input
            type='text'
            placeholder='Search people, companies, topics...'
            value={searchQuery}
            onChange={(e) => handleSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search(searchQuery)}
            className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
          />
        </div>
      </div>

      {/* Suggestions Grid */}
      <div>
        <h2 className='text-lg font-bold text-gray-900 mb-4'>Suggested for You</h2>,
        {loading ? (
          <p className='text-gray-600'>Loading suggestions...</p>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>,
            {suggestions.map((card) => (
              <DiscoveryCardComponent
                key={card.id}
                card={card}
                onFollow={() => followSuggestion(card.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Discovery Card Component
 */
function DiscoveryCardComponent({
  card,
  onFollow
}: {
  card: any,
  onFollow: () => void
}) {
  const icons: Record<string, any> = {
    CREATOR: <User className='w-5 h-5' />,
    HASHTAG: <Hash className='w-5 h-5' />,
    TOPIC: <TrendingUp className='w-5 h-5' />,
    COMPANY: <Building2 className='w-5 h-5' />
  }

  return (
    <div className='bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-all'>,
      {card.imageUrl && (
        <div className='mb-3 h-32 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg' />
      )}
      <div className='flex items-start gap-2 mb-2'>
        <span className='text-gray-600'>{icons[card.type]}</span>
        <h3 className='font-semibold text-gray-900 flex-1'>{card.title}</h3>
      </div>,
      {card.description && (
        <p className='text-sm text-gray-600 mb-3 line-clamp-2'>{card.description}</p>
      )}, {card.followerCount && (
        <p className='text-xs text-gray-500 mb-3'>{card.followerCount.toLocaleString()} followers</p>
      )}
      <button
        onClick={onFollow}
        className='w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all'
      >
        Follow
      </button>
    </div>
  )
}

/**
 * Trending Tab
 */
function TrendingTab() {
  const { trending, loading } = useTrendingTopics()

  return (
    <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>,
      {loading ? (
        <p className='text-gray-600'>Loading trending topics...</p>
      ) : (
        trending.map((item) => {
          const display = formatTrendingDisplay(item)
          return (
            <div
              key={item.id}
              className='bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition-all'
            >
              <div className='flex items-start justify-between mb-4'>
                <div className='flex items-center gap-3'>
                  <span className='text-3xl'>{display.icon}</span>
                  <div>
                    <h3 className='text-lg font-bold text-gray-900'>{display.label}</h3>
                    <p className='text-sm text-gray-600'>{display.subtitle}</p>
                  </div>
                </div>
                <div className='text-right'>
                  <p className='text-2xl font-bold text-gray-900'>#{item.rank}</p>
                  <p className='text-xs text-gray-500'>Trending</p>
                </div>
              </div>

              <div className='grid grid-cols-2 gap-3 mb-4 p-3 bg-gray-50 rounded-lg'>
                <div>
                  <p className='text-xs text-gray-600'>Posts Today</p>
                  <p className='font-semibold text-gray-900'>{item.postsLastDay}</p>
                </div>
                <div>
                  <p className='text-xs text-gray-600'>Growth</p>
                  <p className='font-semibold text-green-600'>+{item.growthRate.toFixed(1)}%</p>
                </div>
              </div>

              <button className='w-full py-2 text-blue-600 border border-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-all'>
                Explore
              </button>
            </div>
          )
        })
      )}
    </div>
  )
}

/**
 * Preferences Tab
 */
function PreferencesTab() {
  const { preferences, updatePreferences } = useFeedPreferences()
  const { interests, addInterest, removeInterest } = useUserInterests()

  return (
    <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>,
      {/* Interests */}
      <div className='lg:col-span-2 space-y-4'>
        <div className='bg-white rounded-lg border border-gray-200 p-6'>
          <h3 className='text-lg font-bold text-gray-900 mb-4 flex items-center gap-2'>
            <Sparkles className='w-5 h-5' />
            Your Interests
          </h3>

          {interests && (
            <div className='space-y-4'>,
              {Object.entries(interests).map(([type, values]: [string, any]) => (
                <div key={type}>
                  <h4 className='font-semibold text-gray-900 text-sm mb-2 capitalize'>{type}</h4>
                  <div className='flex flex-wrap gap-2'>,
                    {values.map((value: string) => (
                      <button
                        key={value}
                        onClick={() => removeInterest(type as any, value)}
                        className='px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-all flex items-center gap-2'
                      >,
                        {value}
                        <span>×</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Settings */}
      <div>
        <div className='bg-white rounded-lg border border-gray-200 p-6 sticky top-[180px]'>
          <h3 className='text-lg font-bold text-gray-900 mb-4 flex items-center gap-2'>
            <Settings className='w-5 h-5' />
            Settings
          </h3>

          <div className='space-y-3'>
            <label className='flex items-center gap-3 cursor-pointer'>
              <input
                type='checkbox'
                defaultChecked={preferences?.showPromoted}
                className='w-4 h-4 rounded'
              />
              <span className='text-sm text-gray-700'>Show promoted content</span>
            </label>
            <label className='flex items-center gap-3 cursor-pointer'>
              <input
                type='checkbox'
                defaultChecked={preferences?.autoPlay}
                className='w-4 h-4 rounded'
              />
              <span className='text-sm text-gray-700'>Auto-play videos</span>
            </label>
            <label className='flex items-center gap-3 cursor-pointer'>
              <input
                type='checkbox'
                defaultChecked={preferences?.showSuggestions}
                className='w-4 h-4 rounded'
              />
              <span className='text-sm text-gray-700'>Show suggestions</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
