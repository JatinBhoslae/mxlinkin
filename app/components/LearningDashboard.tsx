/**
 * LearningDashboard Component
 * Main dashboard for user's learning activities and progress'
 */

'use client'

import { useState } from 'react'
import { BookOpen, Award, TrendingUp, Clock, Target } from 'lucide-react'
import { useEnrollments } from '@/app/hooks/useLearning'
import { getProgressStatusLabel } from '@/lib/learning-utils'

export default function LearningDashboard() {
  const { enrollments, loading, error } = useEnrollments()
  const [activeTab, setActiveTab] = useState<'in-progress' | 'completed'>('in-progress')

  // Filter enrollments based on active tab
  const filteredEnrollments = enrollments.filter(enrollment =>
    activeTab === 'completed'
      ? enrollment.status === 'completed'
      : enrollment.status === 'active'
  )

  // Calculate stats
  const stats = {
    totalEnrollments: enrollments.length,
    inProgress: enrollments.filter(e => e.status === 'active').length,
    completed: enrollments.filter(e => e.status === 'completed').length,
    totalTimeSpent: 0, // This would come from lesson progress data,
    averageProgress:
      enrollments.length > 0
        ? enrollments.reduce((acc, e) => acc + e.progress, 0) / enrollments.length
        : 0
  }

  const formatTime = (minutes: number): string => {
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h`
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h`
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">,
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Learning</h1>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Browse Courses
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">,
        {/* In Progress */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <BookOpen className="w-8 h-8 text-blue-600" />
            <span className="text-2xl font-bold">{stats.inProgress}</span>
          </div>
          <p className="text-sm text-gray-600">Courses In Progress</p>
        </div>

        {/* Completed */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <Award className="w-8 h-8 text-green-600" />
            <span className="text-2xl font-bold">{stats.completed}</span>
          </div>
          <p className="text-sm text-gray-600">Courses Completed</p>
        </div>

        {/* Average Progress */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-purple-600" />
            <span className="text-2xl font-bold">{stats.averageProgress.toFixed(0)}%</span>
          </div>
          <p className="text-sm text-gray-600">Average Progress</p>
        </div>

        {/* Time Spent */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold">{formatTime(stats.totalTimeSpent)}</span>
          </div>
          <p className="text-sm text-gray-600">Total Time Spent</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b">
        <button
          onClick={() => setActiveTab('in-progress')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'in-progress'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          In Progress ({stats.inProgress})
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'completed'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Completed ({stats.completed})
        </button>
      </div>

      {/* Error State */}, {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-lg">,
          {error}
        </div>
      )}
      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-80 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      )}
      {/* Courses List */}
      {!loading && filteredEnrollments.length > 0 && (
        <div className="space-y-4">
          {filteredEnrollments.map(enrollment => (
            <div
              key={enrollment.id}
              className="bg-white border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => {
                // Navigate to course
                window.location.href = `/courses/${enrollment.courseId}`
              }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-1">Course ID: {enrollment.courseId}</h3>
                  <p className="text-sm text-gray-600">
                    Enrolled: {new Date(enrollment.enrolledAt).toLocaleDateString()}
                  </p>
                  {enrollment.lastAccessedAt && (
                    <p className="text-xs text-gray-500">
                      Last accessed: {new Date(enrollment.lastAccessedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
                {enrollment.status === 'completed' && enrollment.certificateId && (
                  <div className="bg-green-600 text-white p-2 rounded-full">
                    <Award className="w-5 h-5" />
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              {enrollment.status === 'active' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">
                      {getProgressStatusLabel(enrollment.progress)}
                    </span>
                    <span className="text-sm text-gray-600">{enrollment.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${enrollment.progress}%` }}
                    />
                  </div>
                </div>
              )}
              {/* Completed Status */}
              {enrollment.status === 'completed' && (
                <div className="flex items-center gap-2 text-green-600">
                  <Award className="w-5 h-5" />
                  <span className="font-semibold">Completed</span>
                  {enrollment.completedAt && (
                    <span className="text-sm text-gray-600">
                      on {new Date(enrollment.completedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}, {/* Empty State */}, {!loading && filteredEnrollments.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Target className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">,
            {activeTab === 'in-progress'
              ? 'No courses in progress'
              : 'No completed courses yet'}
          </h3>
          <p className="text-gray-600 mb-4">,
            {activeTab === 'in-progress'
              ? 'Start learning something new today'
              : 'Complete a course to earn your first certificate'}
          </p>
          <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Browse Courses
          </button>
        </div>
      )}
    </div>
  )
}
