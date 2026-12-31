'use client'

import { useState, useEffect } from 'react'
import { CheckCircle, Circle, Lock, Play, FileText, Award } from 'lucide-react'

interface Lesson {
  id: string
  title: string
  duration: number
  isCompleted: boolean
  isLocked: boolean
  type: 'video' | 'quiz' | 'article'
}

interface CourseProgress {
  courseId: string
  progress: number
  completedLessons: string[]
  currentLesson: string
}

export function CoursePlayer({ courseId }: { courseId: string }) {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<CourseProgress | null>(null)
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCourseData()
  }, [courseId])

  const fetchCourseData = async () => {
    setLoading(true)
    try {
      const [lessonsRes, progressRes] = await Promise.all([
        fetch(`/api/courses/${courseId}/lessons`),
        fetch(`/api/courses/${courseId}/progress`),
      ])

      const lessonsData = await lessonsRes.json()
      const progressData = await progressRes.json()

      setLessons(lessonsData.lessons || [])
      setProgress(progressData.progress)
      
      if (lessonsData.lessons?.length > 0) {
        const currentLessonId = progressData.progress?.currentLesson
        const lesson = lessonsData.lessons.find((l: Lesson) => l.id === currentLessonId) || lessonsData.lessons[0]
        setCurrentLesson(lesson)
      }
    } catch (error) {
      console.error('Failed to fetch course data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLessonComplete = async () => {
    if (!currentLesson) return

    try {
      await fetch(`/api/courses/${courseId}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId: currentLesson.id }),
      })

      // Update local state
      setProgress((prev) => {
        if (!prev) return null
        return {
          ...prev,
          completedLessons: [...prev.completedLessons, currentLesson.id],
          progress: ((prev.completedLessons.length + 1) / lessons.length) * 100,
        }
      })

      setLessons((prev) =>
        prev.map((l) => (l.id === currentLesson.id ? { ...l, isCompleted: true } : l))
      )

      // Move to next lesson
      const currentIndex = lessons.findIndex((l) => l.id === currentLesson.id)
      if (currentIndex < lessons.length - 1) {
        setCurrentLesson(lessons[currentIndex + 1])
      }
    } catch (error) {
      console.error('Failed to mark lesson as complete:', error)
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gray-200 rounded-lg h-96 animate-pulse"></div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Video Player */}
      <div className="lg:col-span-2">
        <div className="bg-black rounded-lg overflow-hidden aspect-video flex items-center justify-center">
          <Play className="w-20 h-20 text-white opacity-50" />
        </div>

        {currentLesson && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 mt-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{currentLesson.title}</h2>
            <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
              <span>{currentLesson.duration} min</span>
              <span>•</span>
              <span className="capitalize">{currentLesson.type}</span>
            </div>

            <div className="flex gap-3">
              {!currentLesson.isCompleted && (
                <button
                  onClick={handleLessonComplete}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 flex items-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Mark as Complete
                </button>
              )}
              {currentLesson.isCompleted && (
                <div className="px-6 py-3 bg-green-100 text-green-700 rounded-lg font-medium flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Completed
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Lesson List */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="p-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Course Content</h3>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${progress?.progress || 0}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {progress?.completedLessons.length || 0} / {lessons.length} lessons completed
            </p>
          </div>
        </div>

        <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
          {lessons.map((lesson, index) => (
            <button
              key={lesson.id}
              onClick={() => !lesson.isLocked && setCurrentLesson(lesson)}
              disabled={lesson.isLocked}
              className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                currentLesson?.id === lesson.id ? 'bg-blue-50' : ''
              } ${lesson.isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  {lesson.isCompleted ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : lesson.isLocked ? (
                    <Lock className="w-5 h-5 text-gray-400" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-gray-500">
                      {index + 1}.
                    </span>
                    {lesson.type === 'video' && <Play className="w-4 h-4 text-gray-400" />}
                    {lesson.type === 'article' && <FileText className="w-4 h-4 text-gray-400" />}
                    {lesson.type === 'quiz' && <Award className="w-4 h-4 text-gray-400" />}
                  </div>
                  <h4 className="font-medium text-gray-900 text-sm">{lesson.title}</h4>
                  <p className="text-xs text-gray-600 mt-1">{lesson.duration} min</p>
                </div>
              </div>
            </button>
          ))}
        </div>

        {progress && progress.progress === 100 && (
          <div className="p-4 bg-green-50 border-t border-green-200">
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 text-green-600" />
              <div>
                <h4 className="font-semibold text-green-900">Course Completed!</h4>
                <p className="text-sm text-green-700">Download your certificate</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
