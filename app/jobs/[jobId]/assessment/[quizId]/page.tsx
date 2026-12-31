'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'

interface QuizQuestion {
  id: string,
  questionText: string,
  type: 'multiple_choice' | 'short_answer' | 'essay'
  options?: string[]
  correctAnswer?: string,
  pointsValue: number
}

interface Quiz {
  id: string,
  title: string,
  description: string,
  jobId: string,
  timeLimit: number // in minutes,
  passingScore: number // percentage,
  questions: QuizQuestion[],
  totalPoints: number
}

interface QuizAttempt {
  id: string,
  quizId: string,
  userId: string,
  answers: Record<string, string>,
  score: number,
  passed: boolean,
  completedAt: string,
  timeSpent: number // in minutes,
  quiz: Quiz
}

export default function TakeQuizPage() {
  const params = useParams() || {}
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const jobId = params.jobId as string
  const quizId = params.quizId as string

  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loading, setLoading] = useState(true)
  const [started, setStarted] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<QuizAttempt | null>(null)

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }

    fetchQuiz()
  }, [session, router, jobId, quizId])

  // Timer countdown
  useEffect(() => {
    if (!started || !quiz || timeRemaining === null || submitted) return

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev === null || prev <= 0) {
          handleSubmitQuiz()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [started, quiz, timeRemaining, submitted])

  const fetchQuiz = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/jobs/${jobId}/assessments/${quizId}`)
      if (!response.ok) throw new Error('Failed to fetch quiz')

      const data = await response.json()
      setQuiz(data)
      setAnswers({})
    } catch (error) {
      showToast('Failed to load assessment', 'error')
      router.back()
    } finally {
      setLoading(false)
    }
  }
  const handleStartQuiz = () => {
    if (!quiz) return
    setStarted(true)
    setTimeRemaining(quiz.timeLimit * 60) // Convert to seconds
  }

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers({ ...answers, [questionId]: answer })
  }

  const handleNextQuestion = () => {
    if (quiz && currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    }
  }

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
    }
  }

  const handleSubmitQuiz = async () => {
    if (!quiz) return

    try {
      const response = await fetch(`/api/jobs/${jobId}/assessments/${quizId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers,
          timeSpent: quiz.timeLimit * 60 - (timeRemaining || 0)
        })
      })

      if (!response.ok) throw new Error('Failed to submit quiz')

      const data = await response.json()
      setResult(data)
      setSubmitted(true)
      showToast('Assessment submitted successfully!', 'success')
    } catch (error) {
      showToast('Failed to submit assessment', 'error')
    }
  }

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return '--:--'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[1128px] mx-auto px-6">
          <div className="bg-white border border-gray-200 rounded-lg p-6 flex justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[1128px] mx-auto px-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-red-600">Assessment not found</p>
          </div>
        </div>
      </div>
    )
  }

  if (!started) {
    // Quiz intro screen
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[720px] mx-auto px-6">
          <Link
            href={`/jobs/${jobId}`}
            className="text-blue-700 hover:underline flex items-center gap-2 mb-6 text-sm font-semibold"
          >
            ← Back to Job
          </Link>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-4">{quiz.title}</h1>
            <p className="text-gray-600 mb-8">{quiz.description}</p>

            <div className="bg-blue-50 rounded-lg p-6 mb-8 border border-blue-200">
              <h2 className="font-semibold text-gray-900 mb-4">Assessment Details</h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-gray-600 text-sm">Questions</div>
                  <div className="text-2xl font-semibold text-gray-900">{quiz.questions.length}</div>
                </div>
                <div>
                  <div className="text-gray-600 text-sm">Time Limit</div>
                  <div className="text-2xl font-semibold text-gray-900">{quiz.timeLimit} min</div>
                </div>
                <div>
                  <div className="text-gray-600 text-sm">Passing Score</div>
                  <div className="text-2xl font-semibold text-gray-900">{quiz.passingScore}%</div>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
              <p className="text-sm text-yellow-900">
                <strong>Important:</strong> Once you start, the timer will begin. You cannot pause or exit the assessment.
                Make sure you have uninterrupted time before starting.
              </p>
            </div>

            <button
              onClick={handleStartQuiz}
              className="w-full px-6 py-3 bg-blue-700 text-white rounded-full font-semibold hover:bg-blue-800"
            >
              Start Assessment
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (submitted && result) {
    // Results screen
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[720px] mx-auto px-6">
          <div className={`rounded-lg border p-8 text-center ${
            result.passed ? 'bg-green-50' : 'bg-red-50'
          }`}>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
              result.passed ? 'bg-green-200' : 'bg-red-200'
            }`}>
              {result.passed ? (
                <svg className="w-8 h-8 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-8 h-8 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
            </div>

            <h1 className={`text-2xl font-semibold mb-4 ${
              result.passed ? 'text-green-900' : 'text-red-900'
            }`}>
              {result.passed ? 'Assessment Passed!' : 'Assessment Not Passed'}
            </h1>

            <div className={`text-6xl font-bold mb-4 ${
              result.passed ? 'text-green-600' : 'text-red-600'
            }`}>
              {result.score}%
            </div>

            <div className={`text-sm mb-8 ${
              result.passed ? 'text-green-800' : 'text-red-800'
            }`}>
              You scored {result.score}% out of 100%. {result.passed ? 'Passing score was ' : 'You needed '}, {quiz.passingScore}% to pass.
            </div>

            <div className="flex gap-3 justify-center">
              <Link
                href={`/jobs/${jobId}`}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-full font-semibold hover:bg-gray-200"
              >
                Back to Job
              </Link>
              <button
                onClick={() => {
                  setStarted(false)
                  setCurrentQuestion(0)
                  setAnswers({})
                  setSubmitted(false)
                  setResult(null)
                }}
                className="px-6 py-2 bg-blue-700 text-white rounded-full font-semibold hover:bg-blue-800"
              >
                Retake Assessment
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Quiz taking screen
  const question = quiz.questions[currentQuestion]
  const answered = answers[question.id] !== undefined
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">,
        {/* Header */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-900">{quiz.title}</h1>
            <div className={`text-2xl font-semibold ${
              (timeRemaining || 0) < 300 ? 'text-red-600' : 'text-gray-900'
            }`}>
              {formatTime(timeRemaining)}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">{question.questionText}</h2>

          {question.type === 'multiple_choice' ? (
            // Multiple Choice
            <div className="space-y-3">,
              {question.options?.map((option) => (
                <label key={option} className="flex items-center p-4 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={option}
                    checked={answers[question.id] === option}
                    onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="ml-3 text-gray-900">{option}</span>
                </label>
              ))}
            </div>
          ) : (
            // Text Answer
            <textarea
              placeholder={question.type === 'essay' ? 'Write your response here...' : 'Type your answer...'}
              value={answers[question.id] || ''}
              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              rows={question.type === 'essay' ? 8 : 3}
              className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:ring-2 focus:ring-blue-200 focus:border-transparent"
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex gap-3 justify-between">
          <button
            onClick={handlePreviousQuestion}
            disabled={currentQuestion === 0}
            className="px-6 py-2 border border-gray-300 text-gray-900 rounded-full font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>

          <div className="flex gap-2">,
            {quiz.questions.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentQuestion(i)}
                className={`w-10 h-10 rounded-full font-semibold transition-colors ${
                  i === currentQuestion
                    ? 'bg-blue-600 text-white'
                    : answers[quiz.questions[i].id] !== undefined
                    ? 'bg-green-100 text-green-900'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >,
                {i + 1}
              </button>
            ))}
          </div>

          {currentQuestion === quiz.questions.length - 1 ? (
            <button
              onClick={handleSubmitQuiz}
              className="px-6 py-2 bg-green-600 text-white rounded-full font-semibold hover:bg-green-700"
            >
              Submit Assessment
            </button>
          ) : (
            <button
              onClick={handleNextQuestion}
              className="px-6 py-2 bg-blue-700 text-white rounded-full font-semibold hover:bg-blue-800"
            >
              Next →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
