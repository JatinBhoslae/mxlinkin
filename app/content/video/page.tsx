'use client'
/* eslint-disable @next/next/no-img-element */

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Video, Upload, Play, ThumbsUp, MessageCircle, BarChart3, Search, MoreHorizontal, Clock3 } from 'lucide-react'
import Link from 'next/link'

interface VideoItem {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  duration: string;
  uploadedAt: string;
  views: number;
  likes: number;
  comments: number;
  status: 'processing' | 'published' | 'draft';
  url: string;
}

export default function VideoManagementPage() {
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'processing'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchVideos()
  }, [])

  const fetchVideos = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      const mockVideos: VideoItem[] = [
        {
          id: '1',
          title: 'Building a Full-Stack App with Next.js 14',
          description: 'Complete tutorial on building modern web applications using Next.js 14, TypeScript, and Prisma.',
          thumbnail: 'https://via.placeholder.com/640x360/3B82F6/FFFFFF?text=Next.js+Tutorial',
          duration: '45:32',
          uploadedAt: '2024-01-28T10:00:00',
          views: 12456,
          likes: 892,
          comments: 134,
          status: 'published',
          url: '/videos/nextjs-fullstack'
        }, {
          id: '2',
          title: 'React Server Components Explained',
          description: 'Deep dive into React Server Components and how they work under the hood.',
          thumbnail: 'https://via.placeholder.com/640x360/8B5CF6/FFFFFF?text=React+Server+Components',
          duration: '28:15',
          uploadedAt: '2024-01-25T14:30:00',
          views: 8234,
          likes: 654,
          comments: 89,
          status: 'published',
          url: '/videos/react-server-components'
        }, {
          id: '3',
          title: 'TypeScript Advanced Patterns',
          description: 'Learn advanced TypeScript patterns for building type-safe applications.',
          thumbnail: 'https://via.placeholder.com/640x360/10B981/FFFFFF?text=TypeScript+Patterns',
          duration: '0:00',
          uploadedAt: '2024-01-29T16:00:00',
          views: 0,
          likes: 0,
          comments: 0,
          status: 'processing',
          url: '#'
        }, {
          id: '4',
          title: 'Web Performance Optimization',
          description: 'Techniques for making your web applications faster and more efficient.',
          thumbnail: 'https://via.placeholder.com/640x360/F59E0B/FFFFFF?text=Performance',
          duration: '35:18',
          uploadedAt: '2024-01-20T09:20:00',
          views: 5678,
          likes: 432,
          comments: 67,
          status: 'published',
          url: '/videos/web-performance'
        }, {
          id: '5',
          title: 'CSS Grid vs Flexbox - When to Use What',
          description: 'Understanding the differences and use cases for CSS Grid and Flexbox.',
          thumbnail: 'https://via.placeholder.com/640x360/EF4444/FFFFFF?text=CSS+Layout',
          duration: '22:45',
          uploadedAt: '2024-01-15T11:45:00',
          views: 0,
          likes: 0,
          comments: 0,
          status: 'draft',
          url: '#'
        }
      ]

      setVideos(mockVideos)
    } catch (error) {
      console.error('Failed to fetch videos:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleUpload = async () => {
    setUploading(true)
    await new Promise(resolve => setTimeout(resolve, 2000))
    // Simulate upload
    setUploading(false)
  }

  const handleDelete = (id: string) => {
    setVideos(videos.filter(v => v.id !== id))
  }

  const filteredVideos = videos.filter((video) => {
    const matchesFilter = filter === 'all' || video.status === filter
    const matchesSearch =
      !searchQuery ||
      video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      video.description.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-700'
      case 'processing':
        return 'bg-yellow-100 text-yellow-700'
      case 'draft':
        return 'bg-gray-100 text-gray-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const totalVideos = videos.length
  const publishedVideos = videos.filter(v => v.status === 'published').length
  const totalViews = videos.reduce((sum, v) => sum + v.views, 0)
  const totalLikes = videos.reduce((sum, v) => sum + v.likes, 0)
  const totalComments = videos.reduce((sum, v) => sum + v.comments, 0)
  const engagement = totalViews > 0 ? ((totalLikes + totalComments) / totalViews) * 100 : 0

  const stats = [
    { label: 'Total videos', value: totalVideos.toLocaleString() },
    { label: 'Published videos', value: publishedVideos.toLocaleString() },
    { label: 'Total views', value: totalViews.toLocaleString() },
    { label: 'Engagement', value: `${engagement.toFixed(1)}%` },
  ]

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
        <Header />
        <main className="mx-auto flex w-full max-w-[1128px] flex-1 px-6 py-6">
          <div className="min-w-0 flex-1 space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse overflow-hidden rounded-xl border border-[#d6d6d6] bg-white">
                <div className="h-56 bg-[#e8e8e8]" />
                <div className="p-5">
                  <div className="mb-3 h-5 w-3/4 rounded bg-[#e8e8e8]" />
                  <div className="h-4 w-full rounded bg-[#e8e8e8]" />
                </div>
              </div>
            ))}
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f3f2ef]">
      <Header />
      <main className="mx-auto flex w-full max-w-[1128px] flex-1 gap-6 px-6 py-6">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-xl border border-[#d6d6d6] bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-[#191919]">Video stats</h2>
              <div className="space-y-3">
                {stats.map((stat) => (
                  <div key={stat.label} className="flex items-center justify-between rounded-lg bg-[#f3f2ef] px-3 py-2.5">
                    <span className="text-xs font-medium text-[#666666]">{stat.label}</span>
                    <span className="text-sm font-bold text-[#0a66c2]">{stat.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <section className="mb-4 overflow-hidden rounded-xl border border-[#d6d6d6] bg-white shadow-sm">
            <div className="p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e8f3ff]">
                    <Video className="h-5 w-5 text-[#0a66c2]" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-[#191919]">Video content</h1>
                    <p className="mt-1 text-sm text-[#666666]">Manage and track your video uploads</p>
                  </div>
                </div>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0a66c2] px-5 text-sm font-semibold text-white transition hover:bg-[#004182] disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Uploading
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload video
                    </>
                  )}
                </button>
              </div>

              <div className="-mb-6 overflow-x-auto">
                <div className="flex min-w-max gap-6 border-b border-[#e5e5e5]" role="tablist" aria-label="Video status">
                  {(['all', 'published', 'processing', 'draft'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={filter === tab}
                      onClick={() => setFilter(tab)}
                      className={`border-b-2 px-1 pb-4 text-sm font-semibold transition-colors ${
                        filter === tab
                          ? 'border-[#0a66c2] text-[#0a66c2]'
                          : 'border-transparent text-[#666666] hover:text-[#191919]'
                      }`}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="mb-4 flex flex-col gap-3 rounded-xl border border-[#d6d6d6] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search videos"
                className="h-10 w-full rounded-md border border-[#8c8c8c] pl-9 pr-3 text-sm text-[#191919] outline-none transition focus:border-[#0a66c2] focus:ring-2 focus:ring-[#dceeff]"
              />
            </div>
            <div className="hidden text-sm font-semibold text-[#666666] sm:block">
              {filteredVideos.length} {filteredVideos.length === 1 ? 'video' : 'videos'}
            </div>
          </section>

          {/* Video feed */}
          {filteredVideos.length > 0 ? (
            <div className="max-w-[720px] space-y-4">
              {filteredVideos.map(video => (
                <div
                  key={video.id}
                  className="overflow-hidden rounded-xl border border-[#d6d6d6] bg-white shadow-sm"
                >
                  <div className="flex items-center justify-between px-5 pb-2 pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0a66c2] text-sm font-bold text-white">
                        VC
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#191919]">Video creator</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-[#666666]">
                          <Clock3 className="h-3 w-3" />
                          Uploaded Jan {video.uploadedAt.slice(8, 10)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(video.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#666666] transition hover:bg-[#e9e9e9] hover:text-[#c52222]"
                      title="Delete video"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="px-5 pb-3">
                    {video.status === 'published' ? (
                      <Link href={video.url}>
                        <h2 className="text-base font-semibold text-[#191919] hover:text-[#0a66c2] hover:underline">
                          {video.title}
                        </h2>
                      </Link>
                    ) : (
                      <h2 className="text-base font-semibold text-[#191919]">{video.title}</h2>
                    )}
                    <p className="mt-1 text-sm leading-5 text-[#666666]">{video.description}</p>
                  </div>

                  <div className="relative border-y border-[#e6e6e6] bg-[#111827]">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className="h-56 w-full object-cover sm:h-72"
                    />
                    {video.status === 'published' && (
                      <>
                        <button
                          type="button"
                          className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#0a66c2] shadow-lg transition hover:scale-105"
                          title="Play video"
                        >
                          <Play className="ml-1 h-7 w-7 fill-current" />
                        </button>
                        <div className="absolute bottom-3 right-3 rounded px-1.5 py-1 text-xs font-semibold text-white bg-black/80">
                        {video.duration}
                        </div>
                      </>
                    )}
                    {video.status === 'processing' && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <div className="text-center">
                          <div className="mx-auto mb-2 h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
                          <p className="text-sm font-semibold text-white">Processing video</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {video.status === 'published' ? (
                    <div className="px-5 py-3">
                      <div className="mb-2 flex items-center justify-between text-xs text-[#666666]">
                        <span>{video.views.toLocaleString()} views</span>
                        <span>{video.likes} reactions</span>
                      </div>
                      <div className="grid grid-cols-3 border-t border-[#e5e5e5] pt-1">
                        <button type="button" className="flex h-10 items-center justify-center gap-2 text-sm font-semibold text-[#666666] hover:rounded-md hover:bg-[#f3f2ef]">
                          <ThumbsUp className="h-4 w-4" /> Like
                        </button>
                        <button type="button" className="flex h-10 items-center justify-center gap-2 text-sm font-semibold text-[#666666] hover:rounded-md hover:bg-[#f3f2ef]">
                          <MessageCircle className="h-4 w-4" /> Comment
                        </button>
                        <button type="button" className="flex h-10 items-center justify-center gap-2 text-sm font-semibold text-[#666666] hover:rounded-md hover:bg-[#f3f2ef]">
                          <BarChart3 className="h-4 w-4" /> Analytics
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between px-5 py-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadge(video.status)}`}>
                        {video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                      </span>
                      <button type="button" onClick={() => handleDelete(video.id)} className="text-sm font-semibold text-[#666666] hover:text-[#c52222]">
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[#d6d6d6] bg-white p-12 text-center">
              <Video className="mx-auto mb-4 h-12 w-12 text-[#a9a9a9]" />
              <p className="font-semibold text-[#191919]">No videos found</p>
              <p className="mt-1 text-sm text-[#666666]">Upload your first video to get started</p>
              <button
                onClick={handleUpload}
                className="mt-5 h-10 rounded-full bg-[#0a66c2] px-5 text-sm font-semibold text-white hover:bg-[#004182]"
              >
                Upload video
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
