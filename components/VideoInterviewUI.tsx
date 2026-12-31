'use client'

import { useState, useEffect, useRef } from 'react'
import { Video, Calendar, Clock, Send, Pause, Play, Download, Trash2, Loader } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

interface Interview {
  id: string
  applicationId: string
  candidateId: string
  recruiterId: string
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  scheduledAt?: string
  startedAt?: string
  completedAt?: string
  videoUrl?: string
  questions: string[]
  answers: {
    questionIndex: number
    videoUrl: string
    duration: number
  }[]
  notes: any
  feedback?: string
}

export function VideoInterviewUI({ applicationId }: { applicationId: string }) {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null)
  const [isScheduling, setIsScheduling] = useState(false)
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<any[]>([])
  const [pendingDeleteInterviewId, setPendingDeleteInterviewId] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch interviews
  const fetchInterviews = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/jobs/interviews/video?applicationId=${applicationId}`)
      if (!response.ok) throw new Error('Failed to fetch interviews')
      const data = await response.json()
      setInterviews(data.interviews || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Schedule interview
  const scheduleInterview = async () => {
    if (!scheduledDate || !scheduledTime) return

    try {
      setIsScheduling(true)
      const response = await fetch('/api/jobs/interviews/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId,
          scheduledAt: `${scheduledDate}T${scheduledTime}`,
          questions: [
            'Tell us about your most recent project.',
            'How do you handle conflicts in a team?',
            'What are your strengths and weaknesses?',
            'Why are you interested in this position?',
            'Do you have any questions for us?',
          ],
        }),
      })

      if (!response.ok) throw new Error('Failed to schedule interview')

      const data = await response.json()
      setSelectedInterview(data.interview)
      setScheduledDate('')
      setScheduledTime('')
      await fetchInterviews()
    } catch (err) {
      alert('Failed to schedule interview')
    } finally {
      setIsScheduling(false)
    }
  }

  // Start recording answer
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4'
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType })
      const chunks: Blob[] = []

      mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data)
      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType })
        const videoUrl = URL.createObjectURL(blob)

        setAnswers((prev) => [
          ...prev,
          {
            questionIndex: currentQuestion,
            videoUrl,
            duration: recordingTime,
            blob,
          },
        ])

        stream.getTracks().forEach((t) => t.stop())
      }

      mediaRecorderRef.current.start()
      setIsRecording(true)
      setRecordingTime(0)

      timerRef.current = setInterval(() => {
        setRecordingTime((t) => {
          if (t >= 600) {
            stopRecording() // Max 10 minutes
            return t
          }
          return t + 1
        })
      }, 1000)
    } catch (err) {
      alert('Camera/microphone access denied')
    }
  }

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
    }
    if (timerRef.current) clearInterval(timerRef.current)
    setIsRecording(false)
  }

  // Submit interview answers
  const submitInterview = async () => {
    if (!selectedInterview || answers.length === 0) return

    try {
      setLoading(true)

      // In production, upload videos to cloud storage first
      // For now, use the local blob URLs
      const response = await fetch(`/api/jobs/interviews/video?interviewId=${selectedInterview.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: answers.map((a) => ({
            questionIndex: a.questionIndex,
            videoUrl: a.videoUrl,
            duration: a.duration,
          })),
          status: 'COMPLETED',
        }),
      })

      if (!response.ok) throw new Error('Failed to submit interview')

      alert('Interview submitted successfully!')
      setSelectedInterview(null)
      setAnswers([])
      setCurrentQuestion(0)
      await fetchInterviews()
    } catch (err) {
      alert('Failed to submit interview')
    } finally {
      setLoading(false)
    }
  }

  // Delete interview
  const deleteInterview = async (interviewId: string) => {
    try {
      const response = await fetch(`/api/jobs/interviews/video?interviewId=${interviewId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete interview')

      await fetchInterviews()
      if (selectedInterview?.id === interviewId) {
        setSelectedInterview(null)
      }
    } catch (err) {
      alert('Failed to delete interview')
    } finally {
      setPendingDeleteInterviewId(null)
    }
  }

  useEffect(() => {
    fetchInterviews()
  }, [applicationId])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (loading && interviews.length === 0) {
    return <div className="text-center py-8">Loading interviews...</div>
  }

  return (
    <div className="space-y-4">
      {/* Schedule Interview */}
      {!selectedInterview && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Schedule Interview</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={scheduleInterview}
              disabled={!scheduledDate || !scheduledTime || isScheduling}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {isScheduling ? (
                <>
                  <Loader className="h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Calendar className="h-4 w-4" />
                  Schedule Interview
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Recording Interface */}
      {selectedInterview && !selectedInterview.videoUrl && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Question {currentQuestion + 1} of {selectedInterview.questions.length}
          </h3>

          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-gray-900 font-semibold">
              {selectedInterview.questions[currentQuestion]}
            </p>
          </div>

          {/* Video Preview */}
          <video
            ref={videoRef}
            className="w-full bg-black rounded-lg mb-4 max-h-96 object-cover"
            autoPlay
            muted={isRecording}
          />

          {/* Recording Controls */}
          <div className="flex gap-3 mb-4">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${
                isRecording
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
            >
              {isRecording ? (
                <>
                  <Pause className="h-4 w-4" />
                  Stop ({formatTime(recordingTime)})
                </>
              ) : (
                <>
                  <Video className="h-4 w-4" />
                  Start Recording
                </>
              )}
            </button>
          </div>

          {/* Navigation */}
          <div className="flex gap-3">
            <button
              onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
              disabled={currentQuestion === 0}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            {currentQuestion === selectedInterview.questions.length - 1 ? (
              <button
                onClick={submitInterview}
                disabled={answers.length !== selectedInterview.questions.length || loading}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Submit
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestion(currentQuestion + 1)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                Next
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interviews List */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-900">Interviews</h3>
        {interviews.length === 0 ? (
          <div className="text-center py-8 text-gray-600">
            <p>No interviews scheduled</p>
          </div>
        ) : (
          interviews.map((interview) => (
            <div
              key={interview.id}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold text-gray-900">Interview</p>
                  <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                    {interview.scheduledAt && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(interview.scheduledAt).toLocaleDateString()}
                      </span>
                    )}
                    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
                      {interview.status}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setPendingDeleteInterviewId(interview.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Answers */}
              {interview.answers.length > 0 && (
                <div className="space-y-2">
                  {interview.answers.map((answer, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-50 rounded p-3 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {interview.questions[answer.questionIndex]}
                        </p>
                        <p className="text-xs text-gray-600">
                          Duration: {formatTime(answer.duration)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button className="p-2 text-blue-600 hover:bg-blue-100 rounded">
                          <Play className="h-4 w-4" />
                        </button>
                        <button className="p-2 text-gray-600 hover:bg-gray-200 rounded">
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={pendingDeleteInterviewId !== null}
        onClose={() => setPendingDeleteInterviewId(null)}
        title="Delete interview"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to delete this interview?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setPendingDeleteInterviewId(null)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => pendingDeleteInterviewId && deleteInterview(pendingDeleteInterviewId)}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
