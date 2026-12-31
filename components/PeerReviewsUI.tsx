'use client'

import { useState, useEffect } from 'react'
import { FileText, Users, Star, CheckCircle, Clock, AlertCircle, Upload } from 'lucide-react'

interface Assignment {
  id: string
  courseId: string
  title: string
  description: string
  dueDate: string
  maxScore: number
  peerReviewCount: number
  rubric: {
    criteria: string
    maxPoints: number
    description: string
  }[]
}

interface Submission {
  id: string
  assignmentId: string
  userId: string
  content: string
  attachmentUrl?: string
  submittedAt: string
  status: 'PENDING' | 'IN_REVIEW' | 'REVIEWED' | 'GRADED'
  user: {
    name: string
    image?: string
  }
}

interface PeerReview {
  id: string
  submissionId: string
  reviewerId: string
  scores: {
    criteria: string
    score: number
    feedback: string
  }[]
  totalScore: number
  overallFeedback: string
  isAnonymous: boolean
  submittedAt: string
  reviewer?: {
    name: string
    image?: string
  }
}

export function PeerReviewsUI({ courseId }: { courseId: string }) {
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)
  const [mySubmission, setMySubmission] = useState<Submission | null>(null)
  const [assignedReviews, setAssignedReviews] = useState<Submission[]>([])
  const [receivedReviews, setReceivedReviews] = useState<PeerReview[]>([])
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<'submit' | 'review' | 'feedback'>('submit')

  const [newSubmission, setNewSubmission] = useState({
    content: '',
    attachmentUrl: '',
  })

  const [currentReview, setCurrentReview] = useState<{
    submissionId: string
    scores: { criteria: string; score: number; feedback: string }[]
    overallFeedback: string
    isAnonymous: boolean
  } | null>(null)

  // Fetch assignments
  const fetchAssignments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/learning/courses/${courseId}/peer-reviews/assignments`)
      if (!response.ok) throw new Error('Failed to fetch assignments')
      
      const data = await response.json()
      setAssignments(data.assignments || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Fetch my submission
  const fetchMySubmission = async (assignmentId: string) => {
    try {
      const response = await fetch(`/api/learning/courses/${courseId}/peer-reviews/assignments/${assignmentId}/my-submission`)
      if (response.ok) {
        const data = await response.json()
        setMySubmission(data.submission)
      } else {
        setMySubmission(null)
      }
    } catch (err) {
      setMySubmission(null)
    }
  }

  // Fetch assigned reviews
  const fetchAssignedReviews = async (assignmentId: string) => {
    try {
      const response = await fetch(`/api/learning/courses/${courseId}/peer-reviews/assignments/${assignmentId}/assigned-reviews`)
      if (!response.ok) throw new Error('Failed to fetch assigned reviews')
      
      const data = await response.json()
      setAssignedReviews(data.submissions || [])
    } catch (err) {
      console.error(err)
    }
  }

  // Fetch received reviews
  const fetchReceivedReviews = async (assignmentId: string) => {
    try {
      const response = await fetch(`/api/learning/courses/${courseId}/peer-reviews/assignments/${assignmentId}/received-reviews`)
      if (!response.ok) throw new Error('Failed to fetch received reviews')
      
      const data = await response.json()
      setReceivedReviews(data.reviews || [])
    } catch (err) {
      console.error(err)
    }
  }

  // Submit assignment
  const submitAssignment = async () => {
    if (!selectedAssignment || !newSubmission.content) {
      alert('Please provide your submission content')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/learning/courses/${courseId}/peer-reviews/assignments/${selectedAssignment.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubmission),
      })

      if (!response.ok) throw new Error('Failed to submit assignment')

      await fetchMySubmission(selectedAssignment.id)
      setNewSubmission({ content: '', attachmentUrl: '' })
      alert('Assignment submitted successfully!')
    } catch (err) {
      alert('Failed to submit assignment')
    } finally {
      setLoading(false)
    }
  }

  // Submit peer review
  const submitPeerReview = async () => {
    if (!currentReview) return

    const allScored = currentReview.scores.every((s) => s.score > 0)
    if (!allScored || !currentReview.overallFeedback) {
      alert('Please complete all criteria scores and provide overall feedback')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/learning/courses/${courseId}/peer-reviews/submissions/${currentReview.submissionId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentReview),
      })

      if (!response.ok) throw new Error('Failed to submit review')

      if (selectedAssignment) {
        await fetchAssignedReviews(selectedAssignment.id)
      }
      setCurrentReview(null)
      alert('Review submitted successfully!')
    } catch (err) {
      alert('Failed to submit review')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAssignments()
  }, [courseId])

  useEffect(() => {
    if (selectedAssignment) {
      fetchMySubmission(selectedAssignment.id)
      fetchAssignedReviews(selectedAssignment.id)
      fetchReceivedReviews(selectedAssignment.id)
    }
  }, [selectedAssignment])

  const calculateAverageScore = () => {
    if (receivedReviews.length === 0) return 0
    const total = receivedReviews.reduce((sum, review) => sum + review.totalScore, 0)
    return total / receivedReviews.length
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Assignment Selection */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Peer Review Assignments</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading && assignments.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-600">Loading assignments...</div>
          ) : assignments.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-600">
              <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p>No peer review assignments yet</p>
            </div>
          ) : (
            assignments.map((assignment) => (
              <button
                key={assignment.id}
                onClick={() => setSelectedAssignment(assignment)}
                className={`text-left p-4 border rounded-lg hover:shadow-md transition-shadow ${
                  selectedAssignment?.id === assignment.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <h3 className="font-bold text-gray-900 mb-2">{assignment.title}</h3>
                <p className="text-sm text-gray-600 line-clamp-2 mb-3">{assignment.description}</p>
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <Clock className="h-3 w-3" />
                  <span>Due {new Date(assignment.dueDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-600 mt-1">
                  <Users className="h-3 w-3" />
                  <span>{assignment.peerReviewCount} peer reviews required</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {selectedAssignment && (
        <>
          {/* View Tabs */}
          <div className="mb-6 flex gap-2">
            <button
              onClick={() => setView('submit')}
              className={`px-4 py-2 rounded-lg font-semibold ${
                view === 'submit' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              My Submission
            </button>
            <button
              onClick={() => setView('review')}
              className={`px-4 py-2 rounded-lg font-semibold ${
                view === 'review' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Review Others ({assignedReviews.length})
            </button>
            <button
              onClick={() => setView('feedback')}
              className={`px-4 py-2 rounded-lg font-semibold ${
                view === 'feedback' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              My Feedback ({receivedReviews.length})
            </button>
          </div>

          {/* Submit View */}
          {view === 'submit' && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Submit Your Work</h3>

              {mySubmission ? (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold text-green-900">Submitted</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      Submitted on {new Date(mySubmission.submittedAt).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600">Status: {mySubmission.status}</p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Your Submission</p>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <p className="text-gray-800 whitespace-pre-wrap">{mySubmission.content}</p>
                      {mySubmission.attachmentUrl && (
                        <a
                          href={mySubmission.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-sm mt-2 inline-block"
                        >
                          View Attachment
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Your Work *</label>
                    <textarea
                      value={newSubmission.content}
                      onChange={(e) => setNewSubmission({ ...newSubmission, content: e.target.value })}
                      rows={8}
                      placeholder="Enter your submission here..."
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Attachment URL (optional)</label>
                    <input
                      type="text"
                      value={newSubmission.attachmentUrl}
                      onChange={(e) => setNewSubmission({ ...newSubmission, attachmentUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <button
                    onClick={submitAssignment}
                    disabled={loading}
                    className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {loading ? 'Submitting...' : 'Submit Assignment'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Review View */}
          {view === 'review' && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Submissions to Review</h3>

              {currentReview ? (
                <div className="space-y-4">
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">Submission Content</p>
                    <p className="text-gray-800 whitespace-pre-wrap">
                      {assignedReviews.find((s) => s.id === currentReview.submissionId)?.content}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {selectedAssignment.rubric.map((criterion, idx) => (
                      <div key={idx} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">{criterion.criteria}</p>
                            <p className="text-sm text-gray-600">{criterion.description}</p>
                          </div>
                          <span className="text-sm text-gray-600">Max: {criterion.maxPoints} pts</span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          max={criterion.maxPoints}
                          value={currentReview.scores[idx]?.score || 0}
                          onChange={(e) => {
                            const updated = [...currentReview.scores]
                            updated[idx] = {
                              ...updated[idx],
                              criteria: criterion.criteria,
                              score: parseInt(e.target.value) || 0,
                            }
                            setCurrentReview({ ...currentReview, scores: updated })
                          }}
                          className="w-24 px-3 py-2 border border-gray-300 rounded text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                        />
                        <textarea
                          value={currentReview.scores[idx]?.feedback || ''}
                          onChange={(e) => {
                            const updated = [...currentReview.scores]
                            updated[idx] = {
                              ...updated[idx],
                              criteria: criterion.criteria,
                              feedback: e.target.value,
                            }
                            setCurrentReview({ ...currentReview, scores: updated })
                          }}
                          rows={2}
                          placeholder="Provide specific feedback..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Overall Feedback *</label>
                    <textarea
                      value={currentReview.overallFeedback}
                      onChange={(e) => setCurrentReview({ ...currentReview, overallFeedback: e.target.value })}
                      rows={4}
                      placeholder="Summarize your overall assessment..."
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="anonymous"
                      checked={currentReview.isAnonymous}
                      onChange={(e) => setCurrentReview({ ...currentReview, isAnonymous: e.target.checked })}
                      className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="anonymous" className="ml-2 text-sm text-gray-700">
                      Submit review anonymously
                    </label>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={submitPeerReview}
                      disabled={loading}
                      className="flex-1 px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      {loading ? 'Submitting...' : 'Submit Review'}
                    </button>
                    <button
                      onClick={() => setCurrentReview(null)}
                      className="px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {assignedReviews.length === 0 ? (
                    <div className="text-center py-8 text-gray-600">
                      <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                      <p>No submissions assigned for review yet</p>
                    </div>
                  ) : (
                    assignedReviews.map((submission) => (
                      <div key={submission.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            {submission.user.image && (
                              <img
                                src={submission.user.image}
                                alt={submission.user.name}
                                className="h-10 w-10 rounded-full"
                              />
                            )}
                            <div>
                              <p className="font-semibold text-gray-900">{submission.user.name}</p>
                              <p className="text-xs text-gray-600">
                                Submitted {new Date(submission.submittedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              setCurrentReview({
                                submissionId: submission.id,
                                scores: selectedAssignment.rubric.map((c) => ({
                                  criteria: c.criteria,
                                  score: 0,
                                  feedback: '',
                                })),
                                overallFeedback: '',
                                isAnonymous: false,
                              })
                            }
                            className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700"
                          >
                            Start Review
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Feedback View */}
          {view === 'feedback' && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Feedback on My Work</h3>
                {receivedReviews.length > 0 && (
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">
                      {calculateAverageScore().toFixed(1)} / {selectedAssignment.maxScore}
                    </div>
                    <p className="text-xs text-gray-600">Average Score</p>
                  </div>
                )}
              </div>

              {receivedReviews.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <Clock className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p>No reviews received yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {receivedReviews.map((review, idx) => (
                    <div key={review.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          {!review.isAnonymous && review.reviewer?.image && (
                            <img
                              src={review.reviewer.image}
                              alt={review.reviewer.name}
                              className="h-10 w-10 rounded-full"
                            />
                          )}
                          <div>
                            <p className="font-semibold text-gray-900">
                              {review.isAnonymous ? 'Anonymous Reviewer' : review.reviewer?.name}
                            </p>
                            <p className="text-xs text-gray-600">
                              {new Date(review.submittedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">
                            {review.totalScore} / {selectedAssignment.maxScore}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 mb-4">
                        {review.scores.map((score, scoreIdx) => (
                          <div key={scoreIdx} className="bg-gray-50 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-semibold text-gray-900">{score.criteria}</span>
                              <span className="text-sm text-gray-600">{score.score} pts</span>
                            </div>
                            <p className="text-sm text-gray-700">{score.feedback}</p>
                          </div>
                        ))}
                      </div>

                      <div className="bg-blue-50 border-l-4 border-blue-600 p-4">
                        <p className="text-sm font-semibold text-blue-900 mb-1">Overall Feedback</p>
                        <p className="text-sm text-gray-800">{review.overallFeedback}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
