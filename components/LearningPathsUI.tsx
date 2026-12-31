'use client'

import { useState, useEffect } from 'react'
import { BookOpen, Award, Clock, TrendingUp, Check, Lock, Play, Plus, Trash2 } from 'lucide-react'

interface Course {
  id: string
  title: string
  description: string
  duration: number
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  thumbnail?: string
}

interface LearningPath {
  id: string
  title: string
  description: string
  difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
  estimatedHours?: number
  duration?: number
  skillsGained?: string[]
  skills?: string[]
  courses?: {
    courseId?: string
    order?: number
    isOptional?: boolean
    isRequired?: boolean
    course?: Course
  }[]
  enrollmentCount?: number
  completionRate?: number
  certificate?: boolean
  createdBy?: {
    id: string
    name: string
    image?: string
  }
  creator?: {
    id: string
    name: string
    image?: string
  }
  createdAt: string
  _count?: {
    enrollments?: number
    courses?: number
  }
}

interface UserProgress {
  pathId: string
  progress: number
  completedCourses: string[]
  currentCourse?: string
  startedAt: string
  certificateIssued: boolean
}

export function LearningPathsUI() {
  const [paths, setPaths] = useState<LearningPath[]>([])
  const [myPaths, setMyPaths] = useState<LearningPath[]>([])
  const [progress, setProgress] = useState<Record<string, UserProgress>>({})
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<'browse' | 'enrolled' | 'create'>('browse')
  const [selectedPath, setSelectedPath] = useState<LearningPath | null>(null)
  
  const [newPath, setNewPath] = useState({
    title: '',
    description: '',
    difficulty: 'BEGINNER' as const,
    skillsGained: [] as string[],
    courses: [] as { courseId: string; order: number; isOptional: boolean }[],
    certificate: true,
  })

  // Helper to normalize learning path data from API
  const normalizePath = (p: any): LearningPath => ({
    id: p.id,
    title: p.title || 'Untitled Path',
    description: p.description || '',
    difficulty: p.difficulty || p.level || 'BEGINNER',
    level: p.level || p.difficulty || 'BEGINNER',
    estimatedHours: p.estimatedHours ?? p.duration ?? 0,
    duration: p.duration ?? p.estimatedHours ?? 0,
    skillsGained: Array.isArray(p.skillsGained)
      ? p.skillsGained
      : Array.isArray(p.skills)
      ? p.skills
      : [],
    courses: Array.isArray(p.courses)
      ? p.courses.map((c: any) => ({
          courseId: c.courseId || c.course?.id || '',
          order: c.order || 1,
          isOptional: c.isOptional !== undefined ? Boolean(c.isOptional) : (c.isRequired !== undefined ? !c.isRequired : false),
          isRequired: c.isRequired !== undefined ? Boolean(c.isRequired) : (c.isOptional !== undefined ? !c.isOptional : true),
          course: c.course || {
            id: c.courseId || '',
            title: 'Course',
            description: '',
            duration: 0,
            level: 'BEGINNER',
          },
        }))
      : [],
    enrollmentCount: p.enrollmentCount ?? p._count?.enrollments ?? 0,
    completionRate: typeof p.completionRate === 'number' ? p.completionRate : 0,
    certificate: p.certificate !== undefined ? p.certificate : true,
    createdBy: p.createdBy || p.creator || { id: '', name: 'Instructor' },
    creator: p.creator || p.createdBy || { id: '', name: 'Instructor' },
    createdAt: p.createdAt || new Date().toISOString(),
    _count: p._count || { enrollments: p.enrollmentCount ?? 0, courses: p.courses?.length ?? 0 }
  })

  // Fetch learning paths
  const fetchPaths = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/learning/paths')
      if (!response.ok) throw new Error('Failed to fetch paths')
      
      const data = await response.json()
      const rawPaths = Array.isArray(data.paths) ? data.paths : []
      setPaths(rawPaths.map(normalizePath))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Fetch my enrolled paths
  const fetchMyPaths = async () => {
    try {
      let response = await fetch('/api/learning/paths/my-enrollments')
      if (!response.ok) {
        response = await fetch('/api/learning/paths?enrolled=true')
      }
      if (!response.ok) {
        setMyPaths([])
        setProgress({})
        return
      }
      
      const data = await response.json()
      const rawPaths = Array.isArray(data.paths) ? data.paths : []
      setMyPaths(rawPaths.map(normalizePath))
      setProgress(data.progress || {})
    } catch (err) {
      console.error(err)
    }
  }

  // Enroll in path
  const enrollInPath = async (pathId: string) => {
    try {
      const response = await fetch(`/api/learning/paths/${pathId}/enroll`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to enroll')

      await fetchMyPaths()
      alert('Successfully enrolled!')
    } catch (err) {
      alert('Failed to enroll in learning path')
    }
  }

  // Create learning path
  const createPath = async () => {
    if (!newPath.title || !newPath.description || newPath.courses.length === 0) {
      alert('Please fill all required fields and add at least one course')
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/learning/paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPath),
      })

      if (!response.ok) throw new Error('Failed to create path')

      await fetchPaths()
      setNewPath({
        title: '',
        description: '',
        difficulty: 'BEGINNER',
        skillsGained: [],
        courses: [],
        certificate: true,
      })
      setView('browse')
    } catch (err) {
      alert('Failed to create learning path')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPaths()
    fetchMyPaths()
  }, [])

  const renderDifficultyBadge = (difficulty: string) => {
    const colors = {
      BEGINNER: 'bg-green-100 text-green-800',
      INTERMEDIATE: 'bg-yellow-100 text-yellow-800',
      ADVANCED: 'bg-red-100 text-red-800',
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[difficulty as keyof typeof colors]}`}>
        {difficulty}
      </span>
    )
  }

  const renderPathCard = (path: LearningPath, isEnrolled: boolean = false) => {
    const pathProgress = progress[path.id]
    const skills = Array.isArray(path.skillsGained)
      ? path.skillsGained
      : Array.isArray((path as any).skills)
      ? (path as any).skills
      : []
    const creator: { id?: string; name: string; image?: string } = (path.createdBy || path.creator || { name: 'Instructor' }) as any
    const difficulty = path.difficulty || path.level || 'BEGINNER'
    const hours = path.estimatedHours ?? path.duration ?? 0
    const enrollments = path.enrollmentCount ?? (path as any)._count?.enrollments ?? 0
    const completionRate = typeof path.completionRate === 'number' ? Math.round(path.completionRate) : 0

    return (
      <div
        key={path.id}
        className="bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-lg transition-shadow cursor-pointer"
        onClick={() => setSelectedPath(path)}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 mb-2">{path.title}</h3>
            <p className="text-sm text-gray-600 line-clamp-2">{path.description}</p>
          </div>
          {renderDifficultyBadge(difficulty)}
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
          <div className="flex items-center gap-1">
            <BookOpen className="h-4 w-4" />
            <span>{(path.courses || []).length} courses</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{hours}h</span>
          </div>
          {path.certificate && (
            <div className="flex items-center gap-1">
              <Award className="h-4 w-4 text-yellow-600" />
              <span>Certificate</span>
            </div>
          )}
        </div>

        {isEnrolled && pathProgress && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-gray-600">Progress</span>
              <span className="font-semibold text-gray-900">{pathProgress.progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: `${pathProgress.progress}%` }}
              />
            </div>
          </div>
        )}

        {skills.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {skills.slice(0, 3).map((skill: string, idx: number) => (
              <span key={idx} className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-semibold">
                {skill}
              </span>
            ))}
            {skills.length > 3 && (
              <span className="text-xs text-gray-600">+{skills.length - 3} more</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2">
            {creator.image && (
              <img
                src={creator.image}
                alt={creator.name}
                className="h-6 w-6 rounded-full"
              />
            )}
            <span className="text-xs text-gray-600">by {creator.name}</span>
          </div>
          <div className="text-xs text-gray-600">
            {enrollments} enrolled • {completionRate}% completion
          </div>
        </div>

        {!isEnrolled && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              enrollInPath(path.id)
            }}
            className="w-full mt-4 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700"
          >
            Enroll Now
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setView('browse')}
            className={`px-4 py-2 rounded-lg font-semibold ${
              view === 'browse' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Browse Paths
          </button>
          <button
            onClick={() => setView('enrolled')}
            className={`px-4 py-2 rounded-lg font-semibold ${
              view === 'enrolled' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            My Paths ({myPaths.length})
          </button>
        </div>
        <button
          onClick={() => setView('create')}
          className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Path
        </button>
      </div>

      {/* Browse View */}
      {view === 'browse' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12 text-gray-600">Loading paths...</div>
          ) : paths.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-600">
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p>No learning paths available yet</p>
            </div>
          ) : (
            paths.map((path) => renderPathCard(path, false))
          )}
        </div>
      )}

      {/* My Paths View */}
      {view === 'enrolled' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myPaths.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-600">
              <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p>You haven't enrolled in any paths yet</p>
              <button
                onClick={() => setView('browse')}
                className="mt-4 px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700"
              >
                Browse Learning Paths
              </button>
            </div>
          ) : (
            myPaths.map((path) => renderPathCard(path, true))
          )}
        </div>
      )}

      {/* Create Path View */}
      {view === 'create' && (
        <div className="bg-white rounded-lg shadow p-6 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Create Learning Path</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Path Title *</label>
              <input
                type="text"
                value={newPath.title}
                onChange={(e) => setNewPath({ ...newPath, title: e.target.value })}
                placeholder="e.g., Full Stack Web Development"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Description *</label>
              <textarea
                value={newPath.description}
                onChange={(e) => setNewPath({ ...newPath, description: e.target.value })}
                rows={3}
                placeholder="Describe what students will learn"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Difficulty Level</label>
              <select
                value={newPath.difficulty}
                onChange={(e) => setNewPath({ ...newPath, difficulty: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Skills Gained (comma-separated)
              </label>
              <input
                type="text"
                value={newPath.skillsGained.join(', ')}
                onChange={(e) =>
                  setNewPath({ ...newPath, skillsGained: e.target.value.split(',').map((s) => s.trim()) })
                }
                placeholder="e.g., React, Node.js, MongoDB"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="certificate"
                checked={newPath.certificate}
                onChange={(e) => setNewPath({ ...newPath, certificate: e.target.checked })}
                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="certificate" className="ml-2 text-sm text-gray-700">
                Issue certificate upon completion
              </label>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Courses *</label>
              <p className="text-xs text-gray-600 mb-2">
                Add courses in the order students should complete them
              </p>
              <div className="space-y-2">
                {newPath.courses.map((course, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-gray-50 p-3 rounded-lg">
                    <span className="font-semibold text-gray-700">#{course.order}</span>
                    <input
                      type="text"
                      value={course.courseId}
                      onChange={(e) => {
                        const updated = [...newPath.courses]
                        updated[idx].courseId = e.target.value
                        setNewPath({ ...newPath, courses: updated })
                      }}
                      placeholder="Course ID"
                      className="flex-1 px-3 py-1 border border-gray-300 rounded text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <label className="flex items-center text-sm text-gray-600">
                      <input
                        type="checkbox"
                        checked={course.isOptional}
                        onChange={(e) => {
                          const updated = [...newPath.courses]
                          updated[idx].isOptional = e.target.checked
                          setNewPath({ ...newPath, courses: updated })
                        }}
                        className="mr-1"
                      />
                      Optional
                    </label>
                    <button
                      onClick={() => {
                        const updated = newPath.courses.filter((_, i) => i !== idx)
                        setNewPath({ ...newPath, courses: updated })
                      }}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => {
                    setNewPath({
                      ...newPath,
                      courses: [
                        ...newPath.courses,
                        { courseId: '', order: newPath.courses.length + 1, isOptional: false },
                      ],
                    })
                  }}
                  className="w-full px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600"
                >
                  + Add Course
                </button>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={createPath}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Learning Path'}
              </button>
              <button
                onClick={() => setView('browse')}
                className="px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
