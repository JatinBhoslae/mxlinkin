/**
 * ProgressTracker Component
 * Visual progress tracker for course completion
 */

'use client'

import { CheckCircle2, Circle, Lock, PlayCircle } from 'lucide-react'
import { getProgressStatusLabel } from '@/lib/learning-utils'
import type { Lesson, LessonProgress } from '@/lib/learning-utils'

export interface ProgressTrackerProps {
  /** Course lessons */
  lessons: Lesson[]
  /** User's progress for each lesson */
  progress: LessonProgress[]
  /** Currently active lesson ID */
  currentLessonId?: string
  /** Callback when a lesson is clicked */
  onLessonClick?: (lessonId: string) => void
  /** Overall course progress percentage */
  overallProgress?: number
}

export default function ProgressTracker({
  lessons,
  progress,
  currentLessonId,
  onLessonClick,
  overallProgress = 0
}: ProgressTrackerProps) {
  // Get progress for a specific lesson
  const getLessonProgress = (lessonId: string): LessonProgress | undefined => {
    return progress.find(p => p.lessonId === lessonId)
  }

  // Check if lesson is completed
  const isLessonCompleted = (lessonId: string): boolean => {
    const lessonProgress = getLessonProgress(lessonId)
    return lessonProgress?.status === 'completed'
  }

  // Check if lesson is in progress
  const isLessonInProgress = (lessonId: string): boolean => {
    const lessonProgress = getLessonProgress(lessonId)
    return lessonProgress?.status === 'in-progress'
  }

  // Check if lesson is locked (previous lessons not completed)
  const isLessonLocked = (lessonIndex: number): boolean => {
    if (lessonIndex === 0) return false
    const previousLesson = lessons[lessonIndex - 1]
    return !isLessonCompleted(previousLesson.id)
  }

  // Get lesson type icon
  const getLessonTypeIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <PlayCircle className="w-4 h-4" />
      case 'article':
        return <Circle className="w-4 h-4" />
      case 'quiz':
        return <Circle className="w-4 h-4" />
      case 'assignment':
        return <Circle className="w-4 h-4" />
      default:
        return <Circle className="w-4 h-4" />
    }
  }

  // Format duration
  const formatDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }

  return (
    <div className="bg-white rounded-lg border p-6">,
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">Course Progress</h3>
          <span className="text-2xl font-bold text-blue-600">{overallProgress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
        <p className="text-sm text-gray-600 mt-2">{getProgressStatusLabel(overallProgress)}</p>
      </div>

      {/* Lessons List */}
      <div className="space-y-2">
        {lessons
          .sort((a, b) => a.order - b.order)
          .map((lesson, index) => {
            const lessonProgress = getLessonProgress(lesson.id)
            const completed = isLessonCompleted(lesson.id)
            const inProgress = isLessonInProgress(lesson.id)
            const locked = isLessonLocked(index)
            const isCurrent = lesson.id === currentLessonId

            return (
              <div
                key={lesson.id}
                onClick={() => {
                  if (!locked && onLessonClick) {
                    onLessonClick(lesson.id)
                  }
                }}
                className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
                  locked
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer hover:bg-gray-50'
                } ${isCurrent ? 'bg-blue-50 border border-blue-200' : ''}`}
              >
                {/* Status Icon */}
                <div className="mt-0.5">
                  {locked ? (
                    <Lock className="w-5 h-5 text-gray-400" />
                  ) : completed ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <Circle
                      className={`w-5 h-5 ${
                        inProgress ? 'text-blue-600' : 'text-gray-400'
                      }`}
                    />
                  )}
                </div>

                {/* Lesson Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p
                        className={`font-medium ${
                          locked ? 'text-gray-500' : 'text-gray-900'
                        }`}
                      >
                        {index + 1}. {lesson.title}
                      </p>
                      {lessonProgress && lessonProgress.progress > 0 && !completed && (
                        <div className="mt-1 w-full bg-gray-200 rounded-full h-1">
                          <div
                            className="bg-blue-600 h-1 rounded-full transition-all"
                            style={{ width: `${lessonProgress.progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 flex-shrink-0">
                      {getLessonTypeIcon(lesson.type)}
                      <span>{formatDuration(lesson.duration)}</span>
                    </div>
                  </div>

                  {/* Quiz Score */}, {lesson.type === 'quiz' && lessonProgress?.quizScore !== undefined && (
                    <p className="text-sm text-gray-600 mt-1">,
                      Score: {lessonProgress.quizScore}%
                    </p>
                  )}, {/* Time Spent */}, {lessonProgress?.timeSpent && lessonProgress.timeSpent > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      Time spent: {formatDuration(lessonProgress.timeSpent)}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
      </div>

      {/* Summary Stats */}
      <div className="mt-6 pt-6 border-t grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-2xl font-bold text-gray-900">,
            {lessons.filter(l => isLessonCompleted(l.id)).length}
          </p>
          <p className="text-xs text-gray-600">Completed</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">,
            {lessons.filter(l => isLessonInProgress(l.id)).length}
          </p>
          <p className="text-xs text-gray-600">In Progress</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{lessons.length}</p>
          <p className="text-xs text-gray-600">Total Lessons</p>
        </div>
      </div>
    </div>
  )
}