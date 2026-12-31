/**
 * CourseCard Component
 * Displays course information in a card format
 */

'use client'

import { Clock, Users, Star, Award, BookOpen } from 'lucide-react'
import { formatCourseDuration, getCourseLevelBadgeColor } from '@/lib/learning-utils'
import type { Course } from '@/lib/learning-utils'

export interface CourseCardProps {
  /** Course data to display */
  course: Course
  /** Callback when enroll button is clicked */
  onEnroll?: (courseId: string) => void
  /** Callback when card is clicked */
  onClick?: (courseId: string) => void
  /** Whether user is enrolled */
  isEnrolled?: boolean
  /** Loading state */
  loading?: boolean
}

export default function CourseCard({
  course,
  onEnroll,
  onClick,
  isEnrolled = false,
  loading = false
}: CourseCardProps) {
  const levelColor = getCourseLevelBadgeColor(course.level)
  const duration = formatCourseDuration(course.duration)

  return (
    <div
      className="bg-white rounded-lg border hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
      onClick={() => onClick && onClick(course.id)}
    >,
      {/* Course Image */}
      <div className="relative h-40 bg-gradient-to-br from-blue-500 to-purple-600">,
        {course.image && (
          <img
            src={course.image}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        )}, {/* Level Badge */}
        <div
          className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold ${levelColor}`}
        >,
          {course.level.charAt(0).toUpperCase() + course.level.slice(1)}
        </div>,
        {/* Certificate Badge */}, {course.hasCertificate && (
          <div className="absolute top-3 left-3 px-3 py-1 bg-white bg-opacity-90 rounded-full text-xs font-semibold text-gray-700 flex items-center gap-1">
            <Award className="w-3 h-3" />
            Certificate
          </div>
        )}
      </div>

      {/* Course Content */}
      <div className="p-4">,
        {/* Title */}
        <h3 className="font-semibold text-lg mb-2 line-clamp-2">{course.title}</h3>

        {/* Instructor */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">,
            {course.instructor.image ? (
              <img
                src={course.instructor.image}
                alt={course.instructor.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-xs font-semibold text-gray-600">,
                {course.instructor.name.charAt(0)}
              </span>
            )}
          </div>
          <span className="text-sm text-gray-600">{course.instructor.name}</span>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">{course.description}</p>

        {/* Stats */}
        <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{duration}</span>
          </div>
          <div className="flex items-center gap-1">
            <BookOpen className="w-4 h-4" />
            <span>{course.lessonCount} lessons</span>
          </div>
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span>{course.rating.toFixed(1)}</span>
          </div>
        </div>

        {/* Enrollment Count */}
        <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
          <Users className="w-4 h-4" />
          <span>{course.enrollmentCount.toLocaleString()} enrolled</span>
        </div>

        {/* Skills Tags */}, {course.skills && course.skills.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">,
            {course.skills.slice(0, 3).map((skill, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
              >,
                {skill}
              </span>
            ))}, {course.skills.length > 3 && (
              <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                +{course.skills.length - 3} more
              </span>
            )}
          </div>
        )}, {/* Price & Enroll */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div>,
            {course.price === 0 ? (
              <span className="text-lg font-bold text-green-600">Free</span>
            ) : (
              <span className="text-lg font-bold text-gray-900">
                ${course.price.toFixed(2)}
              </span>
            )}
          </div>,
          {!isEnrolled && onEnroll && (
            <button
              onClick={e => {
                e.stopPropagation()
                if (!loading) {
                  onEnroll(course.id)
                }
              }}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Enrolling...' : 'Enroll Now'}
            </button>
          )}
          {isEnrolled && (
            <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-semibold">
              Enrolled
            </span>
          )}
        </div>
      </div>
    </div>
  )
}