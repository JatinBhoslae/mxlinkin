'use client'
/* eslint-disable @next/next/no-img-element */

import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Clock, GraduationCap, Search, Star } from 'lucide-react'

interface Course {
  id: string
  title: string
  description: string | null
  category: string | null
  level: string
  thumbnailUrl: string | null
  duration: number | null
  rating: number | null
  enrolled: number
  instructor: {
    id: string
    name: string | null
    image: string | null
  }
}

const LEVEL_STYLES: Record<string, string> = {
  BEGINNER: 'bg-[#eef9f1] text-[#057642]',
  INTERMEDIATE: 'bg-[#eaf4ff] text-[#0a66c2]',
  ADVANCED: 'bg-[#fff0e6] text-[#b24020]',
}

function courseFallback(title: string) {
  const seed = encodeURIComponent(title.slice(0, 24) || 'course')
  return `https://api.dicebear.com/7.x/shapes/svg?seed=${seed}&backgroundColor=0a66c2,004182,70b5f9`
}

function instructorFallback(name: string | null) {
  const seed = encodeURIComponent(name || 'instructor')
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`
}

export function LearningClient() {
  const { data: session } = useSession()
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const limit = 20

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    level: '',
  })

  const quickFilters = ['All', 'Technology', 'Business', 'Design', 'Data', 'Marketing']
  const fetchCourses = useCallback(async (signal: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: (page * limit).toString(),
        ...(filters.q && { q: filters.q }),
        ...(filters.category && { category: filters.category }),
        ...(filters.level && { level: filters.level }),
      })

      const res = await fetch(`/api/courses?${params}`, { signal })
      if (res.ok) {
        const data = await res.json()
        setCourses(data.courses || [])
        setTotal(data.total || 0)
      } else {
        setError('Failed to load courses')
      }
    } catch (err) {
      if (!signal.aborted) {
        setError('An error occurred')
        console.error(err)
      }
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }, [page, filters])

  useEffect(() => {
    const controller = new AbortController()
    void fetchCourses(controller.signal)
    return () => controller.abort()
  }, [fetchCourses])

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFilters((prev) => ({ ...prev, [name]: value }))
    setPage(0)
  }

  const handleCategorySelect = (category: string) => {
    setFilters((prev) => ({ ...prev, category }))
    setPage(0)
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-4 sm:px-6">
        <section className="relative mb-5 overflow-hidden rounded-2xl border border-[#d7e8ff] bg-white shadow-sm">
          <div className="absolute inset-y-0 right-0 hidden w-[42%] bg-gradient-to-br from-[#dceeff] via-[#edf6ff] to-white lg:block" />
          <div className="absolute -right-10 -top-20 hidden h-64 w-64 rounded-full border-[28px] border-white/60 lg:block" />
          <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_300px] lg:items-center lg:p-9">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0a66c2]">
                <GraduationCap className="h-4 w-4" />
                YOUR NEXT SKILL STARTS HERE
              </div>
              <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-[rgba(0,0,0,0.9)] sm:text-4xl">
                Make learning part of your career.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[rgba(0,0,0,0.6)] sm:text-base">
                Build practical skills with expert-led courses, at your own pace.
              </p>
            </div>
            <div className="rounded-xl border border-[#d7e8ff] bg-white/90 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eaf4ff] text-[#0a66c2]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-[rgba(0,0,0,0.9)]">{loading ? '—' : total}</p>
                  <p className="text-xs text-[rgba(0,0,0,0.6)]">courses to explore</p>
                </div>
              </div>
              <Link
                href="/learning/paths"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2] focus-visible:ring-offset-2"
              >
                Explore learning paths
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        <div className="mb-5 rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[rgba(0,0,0,0.85)]">Explore by topic</h2>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {quickFilters.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => handleCategorySelect(filter === 'All' ? '' : filter)}
                  aria-pressed={(filter === 'All' && !filters.category) || filters.category === filter}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    (filter === 'All' && !filters.category) || filters.category === filter
                      ? 'border-[#0a66c2] bg-[#0a66c2] text-white'
                      : 'border-[rgba(0,0,0,0.35)] bg-white text-[rgba(0,0,0,0.7)] hover:border-[#0a66c2] hover:bg-[#eaf4ff] hover:text-[#0a66c2]'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-[rgba(0,0,0,0.08)] pt-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(220px,1fr)_180px_160px_auto]">
              <div className="relative md:col-span-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-[rgba(0,0,0,0.45)]" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search courses"
                  value={filters.q}
                  onChange={handleFilterChange}
                  className="w-full rounded-lg border border-[rgba(0,0,0,0.35)] bg-white py-2.5 pl-10 pr-3 text-sm text-[rgba(0,0,0,0.9)] placeholder:text-[rgba(0,0,0,0.5)] focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
                />
              </div>

              <select
                name="category"
                value={filters.category}
                onChange={handleFilterChange}
                className="rounded-lg border border-[rgba(0,0,0,0.35)] bg-white px-3 py-2.5 text-sm text-[rgba(0,0,0,0.8)] focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
              >
                <option value="">All Categories</option>
                <option value="Technology">Technology</option>
                <option value="Business">Business</option>
                <option value="Design">Design</option>
                <option value="Data">Data</option>
                <option value="Marketing">Marketing</option>
              </select>

              <select
                name="level"
                value={filters.level}
                onChange={handleFilterChange}
                className="rounded-lg border border-[rgba(0,0,0,0.35)] bg-white px-3 py-2.5 text-sm text-[rgba(0,0,0,0.8)] focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
              >
                <option value="">All Levels</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>

              {session && (
                <Link
                  href="/learning/create"
                  className="inline-flex items-center justify-center rounded-full border border-[#0a66c2] px-4 py-2.5 text-sm font-semibold text-[#0a66c2] transition hover:bg-[#eaf4ff]"
                >
                  Create course
                </Link>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white py-16 text-center text-[rgba(0,0,0,0.6)] shadow-sm">
            Loading courses…
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center text-[rgba(0,0,0,0.6)] py-16 bg-white rounded-lg border border-[rgba(0,0,0,0.08)]">
            No courses found
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-xl font-semibold text-[rgba(0,0,0,0.9)]">Explore courses</h2>
                <p className="mt-1 text-sm text-[rgba(0,0,0,0.6)]">Find your next opportunity to grow.</p>
              </div>
              <span className="text-sm text-[rgba(0,0,0,0.6)]">{total} courses</span>
            </div>

            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => {
                const thumb = course.thumbnailUrl || courseFallback(course.title)
                const instructorImg =
                  course.instructor.image || instructorFallback(course.instructor.name)
                return (
                  <Link key={course.id} href={`/learning/${course.id}`} className="group">
                    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[rgba(0,0,0,0.08)] bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#b8d7f4] hover:shadow-md">
                      <div className="relative h-44 w-full overflow-hidden bg-[#dce6f1]">
                        <img
                          src={thumb}
                          alt={course.title}
                          className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-300"
                          loading="lazy"
                          onError={(e) => {
                            const img = e.currentTarget
                            if (img.dataset.fallbackApplied === '1') return
                            img.dataset.fallbackApplied = '1'
                            img.src = courseFallback(course.title)
                          }}
                        />
                        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent" />
                        <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-semibold text-[rgba(0,0,0,0.75)] shadow-sm">
                          <Clock className="h-3.5 w-3.5" />
                          {course.duration ? `${course.duration} min` : 'Self-paced'}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-start gap-1.5 mb-2 flex-wrap">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                              LEVEL_STYLES[course.level] || 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {course.level}
                          </span>
                          {course.category && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#f3f2ef] text-[rgba(0,0,0,0.7)] font-medium">
                              {course.category}
                            </span>
                          )}
                        </div>

                        <h3 className="mb-1 line-clamp-2 text-base font-semibold leading-snug text-[rgba(0,0,0,0.9)] group-hover:text-[#0a66c2]">
                          {course.title}
                        </h3>

                        <p className="mb-3 line-clamp-2 flex-1 text-sm leading-5 text-[rgba(0,0,0,0.65)] group-hover:line-clamp-none group-focus-visible:line-clamp-none">
                          {course.description}
                        </p>

                        <div className="mb-3 flex items-center justify-between text-xs text-[rgba(0,0,0,0.6)]">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5" />
                            {course.enrolled} enrolled
                          </span>
                          {course.rating !== null ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[rgba(0,0,0,0.75)]">
                              <Star className="h-3.5 w-3.5 fill-[#e7a33e] text-[#e7a33e]" />
                              {course.rating.toFixed(1)}
                            </span>
                          ) : (
                            <span className="text-[rgba(0,0,0,0.5)]">Not rated</span>
                          )}
                        </div>

                        <div className="flex items-center justify-between border-t border-[rgba(0,0,0,0.08)] pt-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={instructorImg}
                              alt={course.instructor.name || 'Instructor'}
                              width={28}
                              height={28}
                              className="h-7 w-7 flex-shrink-0 rounded-full bg-[#dce6f1] object-cover"
                              onError={(e) => {
                                const img = e.currentTarget
                                if (img.dataset.fallbackApplied === '1') return
                                img.dataset.fallbackApplied = '1'
                                img.src = instructorFallback(course.instructor.name)
                              }}
                            />
                            <span className="truncate text-sm font-medium text-[rgba(0,0,0,0.75)]">
                              {course.instructor.name || 'Instructor'}
                            </span>
                          </div>

                          <span className="ml-2 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#0a66c2]">
                            View course <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  </Link>
                )
              })}
            </div>

            <div className="flex justify-center gap-2">
              {page > 0 && (
                <button
                  type="button"
                  onClick={() => setPage(page - 1)}
                  className="px-4 py-2 rounded-full border border-[rgba(0,0,0,0.3)] text-sm font-semibold text-[rgba(0,0,0,0.75)] hover:bg-white"
                >
                  Previous
                </button>
              )}
              {(page + 1) * limit < total && (
                <button
                  type="button"
                  onClick={() => setPage(page + 1)}
                  className="px-4 py-2 rounded-full bg-[#0a66c2] text-white text-sm font-semibold hover:bg-[#004182]"
                >
                  Next
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
