'use client'

import { useParams } from 'next/navigation'
import { CoursePlayer } from '@/components/course-player'

export default function CourseViewPage() {
  const params = useParams()
  const courseId = params?.courseId as string

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <CoursePlayer courseId={courseId} />
      </div>
    </div>
  )
}
