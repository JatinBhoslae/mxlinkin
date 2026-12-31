/**
 * Learning System Utilities
 * Handles courses, enrollments, progress tracking, and certifications
 */

export interface Course {
  id: string
  title: string
  description: string
  instructor: {
    id: string
    name: string
    image?: string
    title: string
  }
  image?: string
  level: 'beginner' | 'intermediate' | 'advanced'
  duration: number // in minutes
  lessonCount: number
  enrollmentCount: number
  rating: number
  reviewCount: number
  price: number
  currency: string
  skills: string[]
  category: string
  tags: string[]
  createdAt: string
  updatedAt: string
  isFree: boolean
  hasCertificate: boolean
}

export interface Lesson {
  id: string
  courseId: string
  title: string
  description: string
  order: number
  duration: number // in minutes
  type: 'video' | 'article' | 'quiz' | 'assignment'
  videoUrl?: string
  content?: string
  resources?: Array<{
    title: string
    url: string
    type: 'pdf' | 'link' | 'file'
  }>
}

export interface Quiz {
  id: string
  lessonId: string
  title: string
  passingScore: number
  questions: QuizQuestion[]
}

export interface QuizQuestion {
  id: string
  question: string
  type: 'multiple-choice' | 'true-false' | 'fill-blank'
  options?: string[]
  correctAnswer: string | number
  explanation?: string
}

export interface Enrollment {
  id: string
  userId: string
  courseId: string
  status: 'active' | 'completed' | 'dropped'
  progress: number // 0-100
  enrolledAt: string
  completedAt?: string
  lastAccessedAt: string
  certificateId?: string
}

export interface LessonProgress {
  id: string
  userId: string
  lessonId: string
  courseId: string
  status: 'not-started' | 'in-progress' | 'completed'
  progress: number // 0-100
  timeSpent: number // in seconds
  lastAccessedAt: string
  completedAt?: string
  quizScore?: number
}

export interface Certificate {
  id: string
  userId: string
  courseId: string
  issuedAt: string
  certificateUrl: string
  verificationCode: string
}

export interface LearningPath {
  id: string
  title: string
  description: string
  courses: string[] // course IDs
  estimatedDuration: number // in hours
  level: 'beginner' | 'intermediate' | 'advanced'
  completionRate?: number
}

// Course Validation

/**
 * Validate course data
 */
export function validateCourseData(course: Partial<Course>): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!course.title || course.title.trim().length < 5) {
    errors.push('Course title must be at least 5 characters')
  }

  if (!course.description || course.description.trim().length < 20) {
    errors.push('Course description must be at least 20 characters')
  }

  if (!course.level || !['beginner', 'intermediate', 'advanced'].includes(course.level)) {
    errors.push('Invalid course level')
  }

  if (course.duration && course.duration < 10) {
    errors.push('Course duration must be at least 10 minutes')
  }

  if (course.price && course.price < 0) {
    errors.push('Price cannot be negative')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Format course duration
 */
export function formatCourseDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (remainingMinutes === 0) {
    return `${hours}h`
  }
  return `${hours}h ${remainingMinutes}m`
}

/**
 * Calculate course difficulty score
 */
export function getCourseDifficultyScore(level: Course['level']): number {
  const scores = {
    beginner: 1,
    intermediate: 2,
    advanced: 3,
  }
  return scores[level]
}

/**
 * Get course level badge color
 */
export function getCourseLevelBadgeColor(level: Course['level']): string {
  const colors = {
    beginner: 'bg-green-100 text-green-800',
    intermediate: 'bg-yellow-100 text-yellow-800',
    advanced: 'bg-red-100 text-red-800',
  }
  return colors[level]
}

// Progress Tracking

/**
 * Calculate overall course progress
 */
export function calculateCourseProgress(
  lessonProgresses: LessonProgress[],
  totalLessons: number
): number {
  if (totalLessons === 0) return 0

  const completedLessons = lessonProgresses.filter(lp => lp.status === 'completed').length
  return Math.round((completedLessons / totalLessons) * 100)
}

/**
 * Calculate estimated time remaining
 */
export function calculateTimeRemaining(
  totalDuration: number,
  progress: number
): number {
  return Math.round(totalDuration * (1 - progress / 100))
}

/**
 * Check if course is completed
 */
export function isCourseCompleted(progress: number): boolean {
  return progress >= 100
}

/**
 * Get progress status label
 */
export function getProgressStatusLabel(progress: number): string {
  if (progress === 0) return 'Not Started'
  if (progress < 25) return 'Just Started'
  if (progress < 50) return 'In Progress'
  if (progress < 75) return 'More Than Halfway'
  if (progress < 100) return 'Almost Done'
  return 'Completed'
}

/**
 * Calculate learning streak (consecutive days)
 */
export function calculateLearningStreak(accessDates: string[]): number {
  if (accessDates.length === 0) return 0

  const sortedDates = accessDates
    .map(d => new Date(d).toDateString())
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())

  let streak = 1
  let currentDate = new Date(sortedDates[0])

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i])
    const diffDays = Math.floor(
      (currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
    )

    if (diffDays === 1) {
      streak++
      currentDate = prevDate
    } else if (diffDays > 1) {
      break
    }
  }

  return streak
}

// Quiz & Assessment

/**
 * Validate quiz answer
 */
export function validateQuizAnswer(
  question: QuizQuestion,
  answer: string | number
): boolean {
  if (question.type === 'true-false') {
    return answer === question.correctAnswer
  }
  if (question.type === 'multiple-choice') {
    return answer === question.correctAnswer
  }
  if (question.type === 'fill-blank') {
    return String(answer).toLowerCase().trim() === String(question.correctAnswer).toLowerCase().trim()
  }
  return false
}

/**
 * Calculate quiz score
 */
export function calculateQuizScore(
  questions: QuizQuestion[],
  answers: (string | number)[]
): number {
  if (questions.length === 0) return 0

  const correctAnswers = questions.filter((q, idx) =>
    validateQuizAnswer(q, answers[idx])
  ).length

  return Math.round((correctAnswers / questions.length) * 100)
}

/**
 * Check if quiz passed
 */
export function hasPassedQuiz(score: number, passingScore: number): boolean {
  return score >= passingScore
}

// Recommendations

/**
 * Calculate course match score for user
 */
export function calculateCourseMatchScore(
  course: Course,
  userSkills: string[],
  userLevel: 'beginner' | 'intermediate' | 'advanced'
): number {
  let score = 0

  // Skill match (50%)
  const matchingSkills = course.skills.filter(skill =>
    userSkills.some(us => us.toLowerCase() === skill.toLowerCase())
  )
  const skillScore = (matchingSkills.length / Math.max(course.skills.length, 1)) * 0.5
  score += skillScore

  // Level appropriateness (30%)
  const levelDiff = Math.abs(
    getCourseDifficultyScore(course.level) - getCourseDifficultyScore(userLevel)
  )
  const levelScore = (1 - levelDiff / 2) * 0.3
  score += levelScore

  // Popularity (20%)
  const popularityScore = Math.min(course.enrollmentCount / 1000, 1) * 0.2
  score += popularityScore

  return Math.min(score, 1)
}

/**
 * Filter courses by criteria
 */
export function filterCourses(
  courses: Course[],
  filters: {
    level?: Course['level']
    category?: string
    maxDuration?: number
    maxPrice?: number
    isFree?: boolean
    skills?: string[]
  }
): Course[] {
  let filtered = [...courses]

  if (filters.level) {
    filtered = filtered.filter(c => c.level === filters.level)
  }

  if (filters.category) {
    filtered = filtered.filter(c => c.category === filters.category)
  }

  if (filters.maxDuration) {
    filtered = filtered.filter(c => c.duration <= filters.maxDuration!)
  }

  if (filters.maxPrice !== undefined) {
    filtered = filtered.filter(c => c.price <= filters.maxPrice!)
  }

  if (filters.isFree) {
    filtered = filtered.filter(c => c.isFree)
  }

  if (filters.skills && filters.skills.length > 0) {
    filtered = filtered.filter(c =>
      filters.skills!.some(skill =>
        c.skills.some(cs => cs.toLowerCase() === skill.toLowerCase())
      )
    )
  }

  return filtered
}

/**
 * Sort courses by relevance
 */
export function sortCoursesByRelevance(
  courses: Course[],
  sortBy: 'rating' | 'popularity' | 'recent' | 'duration'
): Course[] {
  return [...courses].sort((a, b) => {
    switch (sortBy) {
      case 'rating':
        return b.rating - a.rating
      case 'popularity':
        return b.enrollmentCount - a.enrollmentCount
      case 'recent':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      case 'duration':
        return a.duration - b.duration
      default:
        return 0
    }
  })
}

// Certification

/**
 * Generate certificate verification code
 */
export function generateCertificateCode(
  userId: string,
  courseId: string,
  issuedAt: string
): string {
  const timestamp = new Date(issuedAt).getTime()
  const hash = `${userId}-${courseId}-${timestamp}`
  return btoa(hash).slice(0, 16).toUpperCase()
}

/**
 * Validate certificate code
 */
export function validateCertificateCode(code: string): boolean {
  return /^[A-Z0-9]{16}$/.test(code)
}

// Learning Path

/**
 * Calculate learning path completion
 */
export function calculatePathCompletion(
  pathCourses: string[],
  completedCourses: string[]
): number {
  if (pathCourses.length === 0) return 0

  const completed = pathCourses.filter(courseId =>
    completedCourses.includes(courseId)
  ).length

  return Math.round((completed / pathCourses.length) * 100)
}

/**
 * Estimate learning path duration
 */
export function estimatePathDuration(courses: Course[]): number {
  return courses.reduce((total, course) => total + course.duration, 0)
}

// Analytics

/**
 * Calculate learning velocity (lessons per week)
 */
export function calculateLearningVelocity(
  completedLessons: number,
  enrollmentDate: string
): number {
  const enrolled = new Date(enrollmentDate)
  const now = new Date()
  const weeksPassed = Math.max(
    Math.ceil((now.getTime() - enrolled.getTime()) / (7 * 24 * 60 * 60 * 1000)),
    1
  )

  return Math.round((completedLessons / weeksPassed) * 10) / 10
}

/**
 * Generate learning statistics
 */
export function generateLearningStats(
  enrollments: Enrollment[],
  lessonProgresses: LessonProgress[]
) {
  const activeEnrollments = enrollments.filter(e => e.status === 'active').length
  const completedEnrollments = enrollments.filter(e => e.status === 'completed').length
  const totalTimeSpent = lessonProgresses.reduce((sum, lp) => sum + lp.timeSpent, 0)
  const completedLessons = lessonProgresses.filter(lp => lp.status === 'completed').length

  return {
    activeEnrollments,
    completedEnrollments,
    totalCourses: enrollments.length,
    completedLessons,
    totalTimeSpent: Math.round(totalTimeSpent / 60), // convert to minutes
    averageProgress:
      enrollments.length > 0
        ? Math.round(enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length)
        : 0,
  }
}
