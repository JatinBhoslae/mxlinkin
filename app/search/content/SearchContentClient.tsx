'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { 
  FileText, 
  Video, 
  Image as ImageIcon, 
  Calendar,
  TrendingUp,
  Search,
  Filter,
  Eye,
  ThumbsUp,
  MessageSquare,
  Share2,
  Bookmark,
  ExternalLink,
  Users,
  Award
} from 'lucide-react'

interface Content {
  id: string,
  type: 'post' | 'article' | 'video' | 'document',
  title: string,
  author: {
    id: string,
    name: string,
    title: string,
    avatar: string
  },
  publishedAt: string,
  views: number,
  reactions: number,
  comments: number,
  shares: number,
  description: string,
  tags: string[]
  thumbnail?: string,
  isSaved: boolean
}

export function SearchContentClient() {
  const router = useRouter()
  const [content, setContent] = useState<Content[]>([
    {
      id: '1',
      type: 'article',
      title: 'The Future of Web Development: AI-Powered Tools',
      author: {
        id: '1',
        name: 'Sarah Johnson',
        title: 'Tech Lead at Google',
        avatar: ''
      },
      publishedAt: '2026-01-30T10:00:00Z',
      views: 12450,
      reactions: 842,
      comments: 156,
      shares: 234,
      description: 'Exploring how AI is transforming the way we build web applications, from code generation to automated testing...',
      tags: ['AI', 'Web Development', 'Machine Learning', 'Future Tech'],
      isSaved: false
    }, {
      id: '2',
      type: 'video',
      title: 'React 19: What\'s New and What You Need to Know',
      author: {
        id: '2',
        name: 'Michael Chen',
        title: 'Senior Frontend Engineer at Meta',
        avatar: ''
      },
      publishedAt: '2026-01-29T14:00:00Z',
      views: 8923,
      reactions: 567,
      comments: 98,
      shares: 145,
      description: 'A comprehensive walkthrough of React 19 features including Server Components, Actions, and improved performance...',
      tags: ['React', 'JavaScript', 'Frontend', 'Tutorial'],
      thumbnail: 'https://placeholder.com/video',
      isSaved: true
    }, {
      id: '3',
      type: 'post',
      title: 'Just shipped a major feature at Amazon!',
      author: {
        id: '3',
        name: 'Emily Rodriguez',
        title: 'Full Stack Developer at Amazon',
        avatar: ''
      },
      publishedAt: '2026-01-28T09:00:00Z',
      views: 3456,
      reactions: 234,
      comments: 45,
      shares: 23,
      description: 'After 6 months of hard work, our team successfully deployed a new microservices architecture that reduced latency by 40%. Here\'s what we learned...',
      tags: ['Engineering', 'AWS', 'Microservices', 'Career'],
      isSaved: false
    }, {
      id: '4',
      type: 'article',
      title: 'Building Scalable Systems: Lessons from Netflix',
      author: {
        id: '4',
        name: 'David Kim',
        title: 'Staff Engineer at Netflix',
        avatar: ''
      },
      publishedAt: '2026-01-27T11:00:00Z',
      views: 15678,
      reactions: 1023,
      comments: 234,
      shares: 456,
      description: 'Deep dive into the architectural patterns and practices that enable Netflix to serve millions of users...',
      tags: ['System Design', 'Scalability', 'Architecture', 'Best Practices'],
      isSaved: true
    }, {
      id: '5',
      type: 'video',
      title: 'Introduction to Kubernetes for Beginners',
      author: {
        id: '5',
        name: 'Jessica Park',
        title: 'DevOps Engineer at Stripe',
        avatar: ''
      },
      publishedAt: '2026-01-26T15:00:00Z',
      views: 6789,
      reactions: 445,
      comments: 87,
      shares: 123,
      description: 'Learn Kubernetes basics in this comprehensive tutorial covering pods, deployments, services, and more...',
      tags: ['Kubernetes', 'DevOps', 'Docker', 'Tutorial'],
      thumbnail: 'https://placeholder.com/k8s',
      isSaved: false
    }, {
      id: '6',
      type: 'document',
      title: 'System Design Interview Guide - Complete PDF',
      author: {
        id: '6',
        name: 'Alex Thompson',
        title: 'Engineering Manager at Airbnb',
        avatar: ''
      },
      publishedAt: '2026-01-25T10:00:00Z',
      views: 9234,
      reactions: 678,
      comments: 145,
      shares: 289,
      description: 'Comprehensive guide covering all aspects of system design interviews with real examples from FAANG companies...',
      tags: ['Interview Prep', 'System Design', 'Career', 'Guide'],
      isSaved: true
    }, {
      id: '7',
      type: 'post',
      title: 'Why I switched from management back to IC role',
      author: {
        id: '7',
        name: 'Maria Garcia',
        title: 'Senior Software Engineer at Apple',
        avatar: ''
      },
      publishedAt: '2026-01-24T13:00:00Z',
      views: 11234,
      reactions: 892,
      comments: 178,
      shares: 234,
      description: 'My journey from engineering manager back to individual contributor and why it was the best decision for my career...',
      tags: ['Career', 'Leadership', 'Engineering', 'Personal Growth'],
      isSaved: false
    }, {
      id: '8',
      type: 'article',
      title: 'Understanding TypeScript Generics: A Practical Guide',
      author: {
        id: '8',
        name: 'Robert Wilson',
        title: 'Tech Writer & Developer',
        avatar: ''
      },
      publishedAt: '2026-01-23T09:00:00Z',
      views: 5432,
      reactions: 367,
      comments: 56,
      shares: 89,
      description: 'Master TypeScript generics with real-world examples and best practices for type-safe code...',
      tags: ['TypeScript', 'Programming', 'Tutorial', 'JavaScript'],
      isSaved: false
    }
  ])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'post' | 'article' | 'video' | 'document'>('all')
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'relevant'>('relevant')

  const handleToggleSave = (contentId: string) => {
    setContent(content.map(c => 
      c.id === contentId ? { ...c, isSaved: !c.isSaved } : c
    ))
  }

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'article':
        return <FileText className="w-5 h-5" />
      case 'video':
        return <Video className="w-5 h-5" />
      case 'document':
        return <FileText className="w-5 h-5" />
      case 'post':
        return <MessageSquare className="w-5 h-5" />
      default:
        return <FileText className="w-5 h-5" />
    }
  }

  const getContentTypeColor = (type: string) => {
    switch (type) {
      case 'article':
        return 'bg-blue-100 text-blue-700'
      case 'video':
        return 'bg-red-100 text-red-700'
      case 'document':
        return 'bg-purple-100 text-purple-700'
      case 'post':
        return 'bg-green-100 text-green-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const filteredContent = content
    .filter(item => {
      const matchesSearch = 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.author.name.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesFilter = filterType === 'all' || item.type === filterType
      
      return matchesSearch && matchesFilter
    })
    .sort((a, b) => {
      if (sortBy === 'recent') {
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      } else if (sortBy === 'popular') {
        return (b.views + b.reactions) - (a.views + a.reactions)
      }
      return 0 // relevant (default order)
    })

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Search className="w-8 h-8 text-blue-700" />
          Content Search
        </h1>
        <p className="text-gray-600">
          Discover articles, videos, and posts from your network
        </p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search content, topics, or authors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
            />
          </div>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="relevant">Most Relevant</option>
            <option value="recent">Most Recent</option>
            <option value="popular">Most Popular</option>
          </select>
        </div>

        {/* Content Type Filters */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterType('all')}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition ${
              filterType === 'all'
                ? 'bg-blue-700 text-white'
                : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
            }`}
          >
            All Content
          </button>
          <button
            onClick={() => setFilterType('post')}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition flex items-center gap-2 ${
              filterType === 'post'
                ? 'bg-blue-700 text-white'
                : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Posts
          </button>
          <button
            onClick={() => setFilterType('article')}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition flex items-center gap-2 ${
              filterType === 'article'
                ? 'bg-blue-700 text-white'
                : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            Articles
          </button>
          <button
            onClick={() => setFilterType('video')}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition flex items-center gap-2 ${
              filterType === 'video'
                ? 'bg-blue-700 text-white'
                : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
            }`}
          >
            <Video className="w-4 h-4" />
            Videos
          </button>
          <button
            onClick={() => setFilterType('document')}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition flex items-center gap-2 ${
              filterType === 'document'
                ? 'bg-blue-700 text-white'
                : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            Documents
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-gray-600">
          <span className="font-semibold text-gray-900">{filteredContent.length}</span> result{filteredContent.length !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* Content List */}
      <div className="space-y-6">
        {filteredContent.map(item => (
          <div
            key={item.id}
            className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition"
          >
            <div className="flex items-start gap-4">
              {/* Author Avatar */}
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                {item.author.name.charAt(0)}
              </div>

              {/* Content Info */}
              <div className="flex-1">
                {/* Author Info */}
                <div className="flex items-center gap-2 mb-2">
                  <p
                    onClick={() => router.push(`/profile/${item.author.id}`)}
                    className="font-semibold text-gray-900 hover:text-blue-700 cursor-pointer"
                  >
                    {item.author.name}
                  </p>
                  <span className="text-gray-600">•</span>
                  <p className="text-sm text-gray-600">{item.author.title}</p>
                </div>

                {/* Content Type and Date */}
                <div className="flex items-center gap-2 mb-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${getContentTypeColor(item.type)}`}>
                    {getContentIcon(item.type)} {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                  </span>
                  <span className="text-sm text-gray-600">
                    {new Date(item.publishedAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Title */}
                <h3
                  onClick={() => router.push('/content')}
                  className="text-2xl font-bold text-gray-900 hover:text-blue-700 cursor-pointer mb-2"
                >
                  {item.title}
                </h3>

                {/* Description */}
                <p className="text-gray-600 mb-4 line-clamp-2">
                  {item.description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {item.tags.map(tag => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold cursor-pointer hover:bg-gray-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Engagement Stats */}
                <div className="flex items-center gap-6 text-sm text-gray-600 mb-4">
                  <span className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    {item.views.toLocaleString()} views
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp className="w-4 h-4" />
                    {item.reactions.toLocaleString()} reactions
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-4 h-4" />
                    {item.comments} comments
                  </span>
                  <span className="flex items-center gap-1">
                    <Share2 className="w-4 h-4" />
                    {item.shares} shares
                  </span>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={() => router.push('/content')}
                    className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center gap-2"
                  >
                    {item.type === 'video' ? 'Watch' : 'Read'}
                    <ExternalLink className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggleSave(item.id)}
                    className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                      item.isSaved
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'border border-gray-300 text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${item.isSaved ? 'fill-current' : ''}`} />
                    {item.isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2">
                    <Share2 className="w-4 h-4" />
                    Share
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredContent.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No content found</h3>
          <p className="text-gray-600">
            Try adjusting your search or filters
          </p>
        </div>
      )}
    </main>
  )
}
