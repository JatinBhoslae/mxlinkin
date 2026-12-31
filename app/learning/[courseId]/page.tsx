'use client'

export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Award, BookOpen, Clock, Play, Star, Users } from 'lucide-react'
import { DiscussionForumUI } from '@/components/DiscussionForumUI'
import { PeerReviewsUI } from '@/components/PeerReviewsUI'

interface Lesson {
  id: string,
  title: string,
  duration: number | null,
  order: number
}

interface CourseDetail {
  id: string,
  title: string,
  description: string | null,
  category: string | null,
  level: string,
  thumbnailUrl: string | null,
  duration: number | null,
  rating: number | null,
  enrolled: number,
  createdAt: string,
  isEnrolled: boolean,
  instructor: {
    id: string,
    name: string | null,
    image: string | null
  },
  lessons: Lesson[]
}

export default function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { data: session } = useSession()
  const [course, setCourse] = useState<CourseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [courseId, setCourseId] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'discussions' | 'assignments'>('overview')

  useEffect(() => {
    params.then((p) => setCourseId(p.courseId))
  }, [params])

  const fetchCourse = useCallback(async () => {
    if (!courseId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/courses/${courseId}`)
      if (res.ok) {
        const data = await res.json()
        setCourse(data)
      } else {
        setCourse(null)
      }
    } catch (err) {
      setCourse(null)
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    fetchCourse()
  }, [fetchCourse])

  const handleEnroll = async () => {
    if (!session?.user?.id || !courseId) return

    setEnrolling(true)
    try {
      const res = await fetch(`/api/courses/${courseId}/enroll`, {
        method: 'POST'
      })

      if (res.ok) {
        setCourse((prev) => (prev ? { ...prev, isEnrolled: true } : null))
      }
    } catch (err) {
      console.error(err)
    } finally {
      setEnrolling(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] px-4 py-16">
        <div className="mx-auto max-w-[1128px] animate-pulse rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white p-8 text-sm text-[rgba(0,0,0,0.6)] shadow-sm">
          Loading course...
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] px-4 py-16">
        <div className="mx-auto max-w-[1128px] rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white p-10 text-center shadow-sm">
          <BookOpen className="mx-auto mb-4 h-10 w-10 text-[#0a66c2]" />
          <p className="mb-4 text-lg font-semibold text-[rgba(0,0,0,0.9)]">Course not found</p>
          <Link href="/learning" className="font-semibold text-[#0a66c2] hover:underline">
            Back to courses
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6 sm:py-8">
      <div className="mx-auto max-w-[1128px] px-4 sm:px-6">
        <Link
          href="/learning"
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[rgba(0,0,0,0.65)] transition hover:text-[#0a66c2]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to courses
        </Link>

        {/* Tabs */}
        <div className="mb-0 rounded-t-2xl border border-[rgba(0,0,0,0.08)] bg-white shadow-sm">
          <div className="flex overflow-x-auto border-b border-[rgba(0,0,0,0.08)] px-2 sm:px-4" role="tablist" aria-label="Course sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              className={`shrink-0 border-b-2 px-4 py-4 text-sm font-semibold transition sm:px-6 ${
                activeTab === 'overview'
                  ? 'border-[#0a66c2] text-[#0a66c2]'
                  : 'border-transparent text-[rgba(0,0,0,0.6)] hover:text-[rgba(0,0,0,0.9)]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'discussions'}
              onClick={() => setActiveTab('discussions')}
              className={`shrink-0 border-b-2 px-4 py-4 text-sm font-semibold transition sm:px-6 ${
                activeTab === 'discussions'
                  ? 'border-[#0a66c2] text-[#0a66c2]'
                  : 'border-transparent text-[rgba(0,0,0,0.6)] hover:text-[rgba(0,0,0,0.9)]'
              }`}
            >
              Discussions
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'assignments'}
              onClick={() => setActiveTab('assignments')}
              className={`shrink-0 border-b-2 px-4 py-4 text-sm font-semibold transition sm:px-6 ${
                activeTab === 'assignments'
                  ? 'border-[#0a66c2] text-[#0a66c2]'
                  : 'border-transparent text-[rgba(0,0,0,0.6)] hover:text-[rgba(0,0,0,0.9)]'
              }`}
            >
              Peer Reviews
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'discussions' ? (
          <div className="rounded-b-2xl border-x border-b border-[rgba(0,0,0,0.08)] bg-white p-4 shadow-sm sm:p-6">
            <DiscussionForumUI courseId={courseId} />
          </div>
        ) : activeTab === 'assignments' ? (
          <div className="rounded-b-2xl border-x border-b border-[rgba(0,0,0,0.08)] bg-white p-4 shadow-sm sm:p-6">
            <PeerReviewsUI courseId={courseId} />
          </div>
        ) : (
          <div className="rounded-b-2xl border-x border-b border-[rgba(0,0,0,0.08)] bg-[#f3f2ef] shadow-sm">
            <div className="grid grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.9fr)]">
              {/* Main content */}
              <div className="min-w-0">
                {/* Thumbnail */}
                <div className="relative mb-5 h-64 w-full overflow-hidden rounded-2xl border border-[rgba(0,0,0,0.08)] bg-[#dce6f1] shadow-sm sm:h-80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      course.thumbnailUrl ||
                      `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(course.title)}&backgroundColor=0a66c2,004182`
                    }
                    alt={course.title}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      const img = e.currentTarget
                      if (img.dataset.fallbackApplied === '1') return
                      img.dataset.fallbackApplied = '1'
                      img.src = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(course.title)}&backgroundColor=0a66c2,004182`
                    }}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
                </div>
                {/* Course Info */}
                <div className="mb-5 rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white p-5 shadow-sm sm:p-7">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#eaf4ff] px-3 py-1 text-xs font-semibold text-[#0a66c2]">
                      {course.level}
                    </span>
                    {course.category && (
                      <span className="rounded-full bg-[#f3f2ef] px-3 py-1 text-xs font-semibold text-[rgba(0,0,0,0.7)]">
                        {course.category}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-semibold leading-tight tracking-tight text-[rgba(0,0,0,0.9)] sm:text-3xl">
                    {course.title}
                  </h1>

                  <p className="mb-5 mt-3 text-sm leading-6 text-[rgba(0,0,0,0.65)] sm:text-base">
                    {course.description || 'Explore the course content and build practical skills at your own pace.'}
                  </p>

                  <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-[rgba(0,0,0,0.08)] py-4 text-sm text-[rgba(0,0,0,0.65)]">
                    <span className="inline-flex items-center gap-2">
                      <Star className="h-4 w-4 fill-[#e7a33e] text-[#e7a33e]" />
                      <strong className="text-[rgba(0,0,0,0.85)]">
                        {course.rating !== null ? course.rating.toFixed(1) : 'N/A'}
                      </strong>
                      <span>rating</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#0a66c2]" />
                      {course.enrolled} enrolled
                    </span>
                    {course.duration && (
                      <span className="inline-flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#0a66c2]" />
                        {course.duration} minutes
                      </span>
                    )}
                  </div>

                  {/* Instructor */}
                  <div>
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[rgba(0,0,0,0.55)]">
                      Instructor
                    </p>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          course.instructor.image ||
                          `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(course.instructor.name || 'instructor')}`
                        }
                        alt={course.instructor.name || 'Instructor'}
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-full border border-[rgba(0,0,0,0.08)] bg-[#dce6f1] object-cover"
                        onError={(e) => {
                          const img = e.currentTarget
                          if (img.dataset.fallbackApplied === '1') return
                          img.dataset.fallbackApplied = '1'
                          img.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(course.instructor.name || 'instructor')}`
                        }}
                      />
                      <Link href={`/profiles/${course.instructor.id}`}>
                        <span className="font-semibold text-[rgba(0,0,0,0.9)] hover:text-[#0a66c2]">
                          {course.instructor.name}
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start">
                {/* CTA */}
                <div className="rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="text-lg font-semibold text-[rgba(0,0,0,0.9)]">
                    {course.isEnrolled ? 'Pick up where you left off' : 'Start learning today'}
                  </h3>
                  <p className="mb-4 mt-1 text-sm leading-5 text-[rgba(0,0,0,0.6)]">
                    Join {course.enrolled} learners building new skills with this course.
                  </p>
                  {!session?.user?.id ? (
                    <Link
                      href="/auth/signin"
                      className="mb-4 inline-flex w-full items-center justify-center rounded-full bg-[#0a66c2] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#004182]"
                    >
                      Sign in to enroll
                    </Link>
                  ) : course.isEnrolled ? (
                    <div className="text-center">
                      <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#eef9f1] px-3 py-1.5 text-sm font-semibold text-[#057642]">
                        <Award className="h-4 w-4" />
                        You&apos;re enrolled
                      </div>
                      <button
                        type="button"
                        disabled
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f3f2ef] px-6 py-3 text-sm font-semibold text-[rgba(0,0,0,0.7)]"
                      >
                        <Play className="h-4 w-4" />
                        Continue Learning
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnroll}
                      disabled={enrolling}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#004182] disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                      {enrolling ? 'Enrolling...' : 'Enroll now'}
                      {!enrolling && <ArrowRight className="h-4 w-4" />}
                    </button>
                  )}
                  <p className="mt-3 text-center text-xs text-[rgba(0,0,0,0.55)]">
                    Learn at your own pace
                  </p>
                </div>

                {/* Lessons */}
                <div className="rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white p-5 shadow-sm sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-[#0a66c2]" />
                      <h3 className="font-semibold text-[rgba(0,0,0,0.9)]">Course content</h3>
                    </div>
                    <span className="rounded-full bg-[#f3f2ef] px-2.5 py-1 text-xs font-medium text-[rgba(0,0,0,0.65)]">
                      {course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'}
                    </span>
                  </div>

                  {course.lessons.length > 0 ? (
                    <div className="space-y-2">
                    {course.lessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        className="flex items-start gap-3 rounded-xl border border-[rgba(0,0,0,0.06)] bg-[#faf9f7] p-3 transition hover:border-[#c9e0f7] hover:bg-[#f5faff]"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0a66c2] shadow-sm">
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-5 text-[rgba(0,0,0,0.85)]">
                            <span className="mr-1.5 text-xs font-semibold text-[rgba(0,0,0,0.45)]">
                              {lesson.order}.
                            </span>
                            {lesson.title}
                          </p>
                          {lesson.duration && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs text-[rgba(0,0,0,0.55)]">
                              <Clock className="h-3 w-3" />
                              {lesson.duration} minutes
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-[#faf9f7] px-4 py-6 text-center text-sm text-[rgba(0,0,0,0.55)]">
                      Course lessons will appear here.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    )
}