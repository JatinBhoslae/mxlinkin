'use client'
/* eslint-disable @typescript-eslint/no-explicit-any, react/no-unescaped-entities */

import { useState, useRef, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

interface SearchBarProps {
  placeholder?: string
  className?: string
  inputClassName?: string
  iconClassName?: string
}

export function SearchBar({
  placeholder = 'Search people, posts, jobs, and companies',
  className = 'relative w-full',
  inputClassName,
  iconClassName,
}: SearchBarProps = {}) {
  const [query, setQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [results, setResults] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (query.length < 2) {
      setResults(null)
      setShowResults(false)
      return
    }

    const debounceTimer = setTimeout(async () => {
      setIsLoading(true)
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=3`)
        if (response.ok) {
          const data = await response.json()
          setResults(data)
          setShowResults(true)
        }
      } catch (error) {
        console.error('Search error:', error)
      } finally {
        setIsLoading(false)
      }
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [query])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`)
      setShowResults(false)
    }
  }

  const handleClear = () => {
    setQuery('')
    setResults(null)
    setShowResults(false)
  }

  return (
    <div ref={searchRef} className={className}>
      <form onSubmit={handleSubmit}>
        <div className="relative flex items-center">
          <Search className={iconClassName || "absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.length >= 2 && setShowResults(true)}
            placeholder={placeholder}
            className={inputClassName || "platform-input h-11 w-full rounded-full pl-11 pr-11 text-sm"}
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      {/* Quick Results Dropdown */}
      {showResults && results && (
        <div className="platform-panel absolute left-0 right-0 top-full z-50 mt-3 max-h-[min(32rem,70vh)] overflow-y-auto rounded-[28px]">
          {isLoading && (
            <div className="p-4 text-center text-sm text-slate-500">Searching...</div>
          )}

          {!isLoading && results.totalResults === 0 && (
            <div className="p-4 text-center text-sm text-slate-500">No results found for "{query}"</div>
          )}

          {!isLoading && results.totalResults > 0 && (
            <>
              {/* People Results */}
              {results.results.people?.length > 0 && (
                <div className="border-b border-[#ece7dd] bg-white">
                  <div className="platform-panel-muted px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                    People
                  </div>
                  {results.results.people.map((person: any) => (
                    <Link
                      key={person.id}
                      href={`/profile/${person.id}`}
                      onClick={() => setShowResults(false)}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-[#faf7f1]"
                    >
                      <div className="relative h-10 w-10 rounded-full flex-shrink-0 overflow-hidden">
                        {person.image ? (
                          <Image
                            src={person.image}
                            alt={person.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#378FE9] to-[#0A66C2] flex items-center justify-center text-white font-semibold">
                            {person.name?.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{person.name}</p>
                        <p className="truncate text-xs text-slate-500">{person.headline || 'MXLinkin Member'}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Posts Results */}
              {results.results.posts?.length > 0 && (
                <div className="border-b border-[#ece7dd] bg-white">
                  <div className="platform-panel-muted px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                    Posts
                  </div>
                  {results.results.posts.map((post: any) => (
                    <Link
                      key={post.id}
                      href={`/feed/${post.id}`}
                      onClick={() => setShowResults(false)}
                      className="block px-4 py-3 transition hover:bg-[#faf7f1]"
                    >
                      <p className="mb-1 text-sm font-semibold text-slate-900">{post.author.name}</p>
                      <p className="line-clamp-2 text-xs text-slate-600">{post.content}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {post.reactions} reactions • {post.comments} comments
                      </p>
                    </Link>
                  ))}
                </div>
              )}

              {/* Jobs Results */}
              {results.results.jobs?.length > 0 && (
                <div className="border-b border-[#ece7dd] bg-white">
                  <div className="platform-panel-muted px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                    Jobs
                  </div>
                  {results.results.jobs.map((job: any) => (
                    <Link
                      key={job.id}
                      href={`/jobs/${job.id}`}
                      onClick={() => setShowResults(false)}
                      className="block px-4 py-3 transition hover:bg-[#faf7f1]"
                    >
                      <p className="text-sm font-semibold text-slate-900">{job.title}</p>
                      <p className="text-xs text-slate-600">{job.company}</p>
                      <p className="text-xs text-slate-500">{job.location}</p>
                    </Link>
                  ))}
                </div>
              )}

              {/* Companies Results */}
              {results.results.companies?.length > 0 && (
                <div className="border-b border-[#ece7dd] bg-white">
                  <div className="platform-panel-muted px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                    Companies
                  </div>
                  {results.results.companies.map((company: any) => (
                    <Link
                      key={company.id}
                      href={`/companies/${company.id}`}
                      onClick={() => setShowResults(false)}
                      className="block px-4 py-3 transition hover:bg-[#faf7f1]"
                    >
                      <p className="text-sm font-semibold text-slate-900">{company.name}</p>
                      <p className="text-xs text-slate-600">{company.industry}</p>
                      <p className="text-xs text-slate-500">
                        {company._count?.followers || 0} followers
                      </p>
                    </Link>
                  ))}
                </div>
              )}

              {/* See All Results Link */}
              <Link
                href={`/search?q=${encodeURIComponent(query)}`}
                onClick={() => setShowResults(false)}
                className="platform-panel-muted block px-4 py-3 text-center text-sm font-semibold text-[#0A66C2] transition hover:bg-[#eef4fb]"
              >
                See all results for "{query}"
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}
