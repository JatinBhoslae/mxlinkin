'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

interface InterviewSlot {
  id: string,
  jobId: string,
  jobTitle: string,
  companyName: string,
  startTime: string,
  endTime: string,
  interviewType: 'phone' | 'video' | 'in_person',
  interviewerId: string,
  interviewerName: string,
  interviewerTitle: string
  location?: string,
  status: 'scheduled' | 'completed' | 'cancelled'
  notes?: string
  feedbackScore?: number
  feedback?: string
}

export function InterviewSchedulingClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [interviews, setInterviews] = useState<InterviewSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [selectedInterview, setSelectedInterview] = useState<InterviewSlot | null>(null)
  const [pendingCancelInterviewId, setPendingCancelInterviewId] = useState<string | null>(null)
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackScore, setFeedbackScore] = useState(0)

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchInterviews()
  }, [session, router])

  const fetchInterviews = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/jobs/interviews')
      if (!response.ok) throw new Error('Failed to fetch interviews')
      const data = await response.json()
      setInterviews(data)
    } catch (error) {
      console.error('Failed to fetch interviews:', error)
      showToast('Failed to load interviews', 'error')
    } finally {
      setLoading(false)
    }
  }

  const scheduleInterview = async (slot: Partial<InterviewSlot>) => {
    try {
      const response = await fetch('/api/jobs/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slot)
      })

      if (!response.ok) throw new Error('Failed to schedule interview')
      const newInterview = await response.json()

      setInterviews([...interviews, newInterview])
      setShowModal(false)
      showToast('Interview scheduled successfully', 'success')
    } catch (error) {
      console.error('Failed to schedule interview:', error)
      showToast('Failed to schedule interview', 'error')
    }
  }

  const cancelInterview = async (interviewId: string) => {
    try {
      const response = await fetch(`/api/jobs/interviews/${interviewId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to cancel interview')

      setInterviews(interviews.filter(i => i.id !== interviewId))
      showToast('Interview cancelled', 'success')
    } catch (error) {
      console.error('Failed to cancel interview:', error)
      showToast('Failed to cancel interview', 'error')
    }
  }

  const submitFeedback = async () => {
    if (!selectedInterview || !feedbackText.trim()) {
      showToast('Please provide feedback', 'error')
      return
    }

    try {
      const response = await fetch(`/api/jobs/interviews/${selectedInterview.id}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feedback: feedbackText,
          score: feedbackScore
        })
      })

      if (!response.ok) throw new Error('Failed to submit feedback')
      const updated = await response.json()

      setInterviews(interviews.map(i => i.id === selectedInterview.id ? updated : i))
      setShowFeedbackModal(false)
      setFeedbackText('')
      setFeedbackScore(0)
      setSelectedInterview(null)
      showToast('Feedback submitted successfully', 'success')
    } catch (error) {
      console.error('Failed to submit feedback:', error)
      showToast('Failed to submit feedback', 'error')
    }
  }

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-50 text-blue-700 border-blue-200'
      case 'completed':
        return 'bg-green-50 text-green-700 border-green-200'
      case 'cancelled':
        return "bg-red-50 text-red-700 border-red-200"
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200'
    }
  }

  const getInterviewTypeIcon = (type: string) => {
    switch (type) {
      case 'phone':
        return '📞'
      case 'video':
        return '📹'
      case 'in_person':
        return '👤'
      default:
        return '📅'
    }
  }

  const upcomingInterviews = interviews
    .filter(i => i.status === 'scheduled' && new Date(i.startTime) > new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())

  const pastInterviews = interviews
    .filter(i => i.status === 'completed' || (i.status === 'scheduled' && new Date(i.startTime) <= new Date()))
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())

  return (
    <>
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading interviews...</p>
        </div>
      ) : (
        <>
          {/* Upcoming Interviews */}
          <div className="mb-12">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Upcoming Interviews</h2>
            {upcomingInterviews.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
                <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-gray-600 mb-4">No upcoming interviews scheduled</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingInterviews.map((interview) => (
                  <div key={interview.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-sm transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h3>
                        <p className="text-sm text-gray-600">{interview.companyName}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(interview.status)}`}>
                        {interview.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600">Date & Time</p>
                        <p className="font-semibold text-gray-900">
                          {formatDateTime(interview.startTime)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Interview Type</p>
                        <p className="font-semibold text-gray-900">
                          {getInterviewTypeIcon(interview.interviewType)} {interview.interviewType.replace('_', ' ')}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Interviewer</p>
                        <p className="font-semibold text-gray-900">{interview.interviewerName}</p>
                        <p className="text-sm text-gray-600">{interview.interviewerTitle}</p>
                      </div>
                      {interview.location && (
                        <div>
                          <p className="text-sm text-gray-600">Location</p>
                          <p className="font-semibold text-gray-900">{interview.location}</p>
                        </div>
                      )}
                    </div>

                    {interview.notes && (
                      <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm font-medium text-blue-900">Notes:</p>
                        <p className="text-sm text-blue-800 mt-1">{interview.notes}</p>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        onClick={() => {
                          const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(interview.jobTitle + ' Interview')}&dates=${new Date(interview.startTime).toISOString().replace(/[-:]/g, '').split('.')[0]}Z/${new Date(interview.endTime).toISOString().replace(/[-:]/g, '').split('.')[0]}Z`
                          window.open(calendarUrl, '_blank')
                        }}
                        className="flex-1 px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors text-sm font-semibold"
                      >
                        Add to Calendar
                      </button>
                      <button
                        onClick={() => setPendingCancelInterviewId(interview.id)}
                        className="px-4 py-2 text-red-600 border border-red-200 rounded-full hover:bg-red-50 transition-colors text-sm font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Past Interviews */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Past Interviews</h2>
            {pastInterviews.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
                <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-gray-600">No past interviews</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pastInterviews.map((interview) => (
                  <div key={interview.id} className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-sm transition-shadow opacity-90">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{interview.jobTitle}</h3>
                        <p className="text-sm text-gray-600">{interview.companyName}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(interview.status)}`}>
                        {interview.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600">Date & Time</p>
                        <p className="font-semibold text-gray-900">{formatDateTime(interview.startTime)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Interview Type</p>
                        <p className="font-semibold text-gray-900">
                          {getInterviewTypeIcon(interview.interviewType)} {interview.interviewType.replace('_', ' ')}
                        </p>
                      </div>
                    </div>

                    {interview.status === 'completed' && (
                      <>
                        {interview.feedbackScore && (
                          <div className="mb-4 p-4 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-sm font-medium text-green-900">Feedback Score</p>
                            <div className="flex items-center mt-2">
                              <div className="flex gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <span key={i} className={i < (interview.feedbackScore || 0) ? 'text-yellow-400' : 'text-gray-300'}>
                                    ★
                                  </span>
                                ))}
                              </div>
                              <span className="ml-2 text-sm text-green-800">{interview.feedbackScore}/5</span>
                            </div>
                          </div>
                        )}
                        {interview.feedback && (
                          <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-sm font-medium text-gray-900">Feedback</p>
                            <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">{interview.feedback}</p>
                          </div>
                        )}
                        {!interview.feedback && (
                          <button
                            onClick={() => {
                              setSelectedInterview(interview)
                              setShowFeedbackModal(true)
                            }}
                            className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors text-sm font-semibold"
                          >
                            Add Feedback
                          </button>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && selectedInterview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 border border-gray-200">
            <div className="border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Interview Feedback for {selectedInterview.jobTitle}</h2>
              <button
                onClick={() => {
                  setShowFeedbackModal(false)
                  setSelectedInterview(null)
                  setFeedbackText('')
                  setFeedbackScore(0)
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-3">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      onClick={() => setFeedbackScore(score)}
                      className={`text-3xl transition-colors ${
                        score <= feedbackScore ? 'text-yellow-400' : 'text-gray-300'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Feedback</label>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share your experience during this interview..."
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowFeedbackModal(false)
                  setSelectedInterview(null)
                  setFeedbackText('')
                  setFeedbackScore(0)
                }}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitFeedback}
                className="px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors font-semibold"
              >
                Submit Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={!!pendingCancelInterviewId}
        onClose={() => setPendingCancelInterviewId(null)}
        title="Cancel interview?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This interview will be removed from your schedule.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingCancelInterviewId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-full hover:bg-gray-50"
          >
            Keep Interview
          </button>
          <button
            onClick={async () => {
              if (!pendingCancelInterviewId) return
              const interviewId = pendingCancelInterviewId
              setPendingCancelInterviewId(null)
              await cancelInterview(interviewId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-full hover:bg-red-700"
          >
            Cancel Interview
          </button>
        </div>
      </Modal>
    </>
  )
}
