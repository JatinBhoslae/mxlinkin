'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Info, ChevronDown, ChevronUp, ChevronRight, Newspaper } from 'lucide-react'
import type { NewsItem } from '@/lib/news'
import { Footer } from '@/components/Footer'
import { useStickySidebar } from '@/lib/hooks/useStickySidebar'

interface FeedRightSidebarProps {
  initialNews?: NewsItem[]
}

const PUZZLES = [
  {
    slug: 'zip',
    title: 'Zip #608',
    played: '79 connections played',
    bg: 'bg-[#E86034]',
    icon: '⚡',
  },
  {
    slug: 'wend',
    title: 'Wend #160',
    played: '41 connections played',
    bg: 'bg-[#EAB308]',
    icon: '🔤',
  },
  {
    slug: 'patches',
    title: 'Patches #243',
    played: '40 connections played',
    bg: 'bg-[#3B82F6]',
    icon: '🧩',
  },
  {
    slug: 'mini-sudoku',
    title: 'Mini Sudoku #461',
    played: '35 connections played',
    bg: 'bg-[#10B981]',
    icon: '🔢',
  },
]

export function FeedRightSidebar({ initialNews }: FeedRightSidebarProps) {
  const [newsList, setNewsList] = useState<NewsItem[]>(initialNews || [])
  const [isLoading, setIsLoading] = useState<boolean>(!initialNews || initialNews.length === 0)
  const [showAllNews, setShowAllNews] = useState(false)
  const sidebarRef = useStickySidebar<HTMLElement>({ topOffset: 76, bottomOffset: 16 })

  useEffect(() => {
    if (initialNews && initialNews.length > 0) {
      setNewsList(initialNews)
      setIsLoading(false)
      return
    }

    let isMounted = true
    const fetchNews = async () => {
      try {
        setIsLoading(true)
        const res = await fetch('/api/news')
        if (res.ok) {
          const data = await res.json()
          if (isMounted && Array.isArray(data.news)) {
            setNewsList(data.news)
          }
        }
      } catch (err) {
        console.error('Failed to fetch real-time news:', err)
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void fetchNews()
    return () => {
      isMounted = false
    }
  }, [initialNews])

  const visibleNews = showAllNews ? newsList : newsList.slice(0, 5)

  return (
    <aside ref={sidebarRef} className="w-full space-y-3">
      {/* Unified Single Card for News & Puzzles */}
      <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
        {/* Top: News Header */}
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-[15px] font-semibold text-slate-900 leading-tight">
            MXLinkin News
          </h3>
          <span title="Real-time professional news updates" className="cursor-pointer">
            <Info className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600 transition-colors" />
          </span>
        </div>

        <p className="text-xs text-slate-500 font-normal mb-2.5">
          Top stories
        </p>

        {/* Loading State */}
        {isLoading && newsList.length === 0 && (
          <div className="space-y-3 py-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse space-y-1.5 p-1">
                <div className="h-3 w-4/5 rounded bg-slate-200" />
                <div className="h-2.5 w-2/5 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && newsList.length === 0 && (
          <div className="py-4 text-center">
            <Newspaper className="mx-auto h-6 w-6 text-slate-300" />
            <p className="mt-1 text-xs text-slate-500">No news available at this time.</p>
          </div>
        )}

        {/* Real News Items */}
        {newsList.length > 0 && (
          <div className="space-y-2">
            {visibleNews.map((news) => {
              const subtitle = news.readersCount
                ? `${news.timeAgo} · ${news.readersCount}`
                : news.source
                ? `${news.timeAgo} · ${news.source}`
                : news.timeAgo

              const content = (
                <div className="group block rounded-md p-1 transition hover:bg-[#F3F6F8]">
                  <h4 className="text-xs font-semibold text-slate-800 leading-snug group-hover:text-[#0A66C2] transition-colors line-clamp-2">
                    {news.title}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {subtitle}
                  </p>
                </div>
              )

              if (news.isExternal && news.url.startsWith('http')) {
                return (
                  <a
                    key={news.id}
                    href={news.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    {content}
                  </a>
                )
              }

              return (
                <Link key={news.id} href={news.url || '/trending'} className="block">
                  {content}
                </Link>
              )
            })}
          </div>
        )}

        {/* Show More News Button */}
        {newsList.length > 5 && (
          <div className="mt-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAllNews((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0A66C2] transition-colors"
            >
              <span>{showAllNews ? 'Show less news' : 'Show more news'}</span>
              {showAllNews ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Divider separating News and Puzzles inside the same card */}
        <div className="my-3.5 border-t border-[#E5E7EB]" />

        {/* Bottom: Today's Puzzles */}
        <div>
          <h3 className="text-[15px] font-semibold text-slate-900 leading-tight mb-2.5">
            Today&apos;s puzzles
          </h3>

          <div className="space-y-1.5">
            {PUZZLES.map((puzzle) => (
              <Link
                key={puzzle.slug}
                href={`/games/${puzzle.slug}`}
                className="group flex items-center justify-between rounded-lg p-1.5 transition hover:bg-[#F3F6F8]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${puzzle.bg} text-white text-base shadow-xs group-hover:scale-105 transition-transform`}
                  >
                    {puzzle.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800 group-hover:text-[#0A66C2] transition-colors">
                      {puzzle.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {puzzle.played}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#0A66C2] transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      </div>
      <Footer variant="compact" className="px-2 pb-1" />
    </aside>
  )
}
