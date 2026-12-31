'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'

interface CreatePollModalProps {
  isOpen: boolean
  onClose: () => void
  onPollCreated: (poll: CreatedPoll) => void
}

interface CreatedPoll {
  id: string
  postId: string
  question: string
  endsAt: string | null
  options: Array<{
    id: string
    optionText: string
    voteCount: number
  }>
}

function isCreatedPoll(value: unknown): value is CreatedPoll {
  if (!value || typeof value !== 'object') return false

  const poll = value as Record<string, unknown>
  return (
    typeof poll.id === 'string' &&
    typeof poll.postId === 'string' &&
    typeof poll.question === 'string' &&
    (typeof poll.endsAt === 'string' || poll.endsAt === null) &&
    Array.isArray(poll.options) &&
    poll.options.every(
      (option: unknown) =>
        option !== null &&
        typeof option === 'object' &&
        typeof (option as Record<string, unknown>).id === 'string' &&
        typeof (option as Record<string, unknown>).optionText === 'string' &&
        typeof (option as Record<string, unknown>).voteCount === 'number',
    )
  )
}

export default function CreatePollModal({ isOpen, onClose, onPollCreated }: CreatePollModalProps) {
  const { showToast } = useToast()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [duration, setDuration] = useState(7) // days
  const [creating, setCreating] = useState(false)

  const addOption = () => {
    if (options.length < 4) {
      setOptions([...options, ''])
    }
  }

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index))
    }
  }

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options]
    newOptions[index] = value
    setOptions(newOptions)
  }

  const createPoll = async () => {
    // Validation
    if (!question.trim()) {
      showToast('Please enter a poll question', 'error')
      return
    }

    const validOptions = options.filter(opt => opt.trim())
    if (validOptions.length < 2) {
      showToast('Please provide at least 2 options', 'error')
      return
    }

    try {
      setCreating(true)
      const response = await fetch('/api/feed/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          options: validOptions,
          duration
        })
      })

      const data: unknown = await response.json().catch(() => null)
      if (!response.ok) {
        const errorMessage =
          data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Failed to create poll'
        throw new Error(errorMessage)
      }

      if (!isCreatedPoll(data)) {
        throw new Error('Poll creation returned an invalid response')
      }

      showToast('Poll created successfully!', 'success')
      onPollCreated(data)
      resetForm()
      onClose()
    } catch (error) {
      console.error('Failed to create poll:', error)
      showToast(error instanceof Error ? error.message : 'Failed to create poll', 'error')
    } finally {
      setCreating(false)
    }
  }

  const resetForm = () => {
    setQuestion('')
    setOptions(['', ''])
    setDuration(7)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">Create a Poll</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Question */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Your poll question
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question..."
              maxLength={140}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <p className="text-sm text-gray-500 mt-1">{question.length}/140 characters</p>
          </div>

          {/* Options */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Poll options
            </label>
            <div className="space-y-3">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    maxLength={80}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {options.length > 2 && (
                    <button
                      onClick={() => removeOption(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove option"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {options.length < 4 && (
              <button
                onClick={addOption}
                className="mt-3 text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add option (max 4)
              </button>
            )}
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Poll duration
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={1}>1 day</option>
              <option value={3}>3 days</option>
              <option value={7}>1 week</option>
              <option value={14}>2 weeks</option>
              <option value={30}>1 month</option>
            </select>
          </div>

          {/* Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900">
              <strong>💡 Tip:</strong> Polls are a great way to engage your network and gather insights. 
              Your connections will be able to vote and see live results.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={creating}
            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={createPoll}
            disabled={creating || !question.trim() || options.filter(o => o.trim()).length < 2}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {creating ? 'Creating...' : 'Create Poll'}
          </button>
        </div>
      </div>
    </div>
  )
}
