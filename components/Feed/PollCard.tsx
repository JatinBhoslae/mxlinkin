'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useToast } from '@/components/ui/Toast'

interface PollOption {
  id: string
  text: string
  votes: number
  percentage: number
}

interface Poll {
  id: string
  question: string
  options: PollOption[]
  totalVotes: number
  endsAt: string
  hasVoted: boolean
  userVote?: string
  createdAt: string
}

interface PollCardProps {
  poll: Poll
  onVote?: () => void
}

export default function PollCard({ poll, onVote }: PollCardProps) {
  const { data: session } = useSession()
  const { showToast } = useToast()
  const [voting, setVoting] = useState(false)
  const [hasVoted, setHasVoted] = useState(poll.hasVoted)
  const [userVote, setUserVote] = useState(poll.userVote)
  const [pollData, setPollData] = useState(poll)

  const isExpired = new Date(poll.endsAt) < new Date()
  const showResults = hasVoted || isExpired

  const castVote = async (optionId: string) => {
    if (!session || hasVoted || isExpired) return

    try {
      setVoting(true)
      const response = await fetch(`/api/feed/polls/${poll.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId })
      })

      if (!response.ok) throw new Error('Failed to vote')
      
      const updated = await response.json()
      setPollData(updated)
      setHasVoted(true)
      setUserVote(optionId)
      showToast('Vote recorded!', 'success')
      onVote?.()
    } catch (error) {
      console.error('Failed to vote:', error)
      showToast('Failed to cast vote', 'error')
    } finally {
      setVoting(false)
    }
  }

  const getTimeRemaining = () => {
    const now = new Date()
    const end = new Date(poll.endsAt)
    const diff = end.getTime() - now.getTime()

    if (diff <= 0) return 'Poll ended'

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} left`
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} left`
    return 'Less than 1 hour left'
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Poll Question */}
      <div className="mb-4">
        <div className="flex items-start gap-2 mb-2">
          <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
          </svg>
          <h3 className="font-semibold text-gray-900 text-lg">{poll.question}</h3>
        </div>
      </div>

      {/* Options */}
      <div className="space-y-3 mb-4">
        {pollData.options.map((option) => {
          const isUserVote = userVote === option.id

          return (
            <div key={option.id}>
              {showResults ? (
                // Results View
                <div className="relative">
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-sm ${isUserVote ? 'font-semibold text-blue-600' : 'text-gray-700'}`}>
                      {option.text}
                      {isUserVote && ' ✓'}
                    </span>
                    <span className="text-sm font-medium text-gray-900">
                      {option.percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 flex items-center px-3 ${
                        isUserVote
                          ? 'bg-blue-600'
                          : 'bg-gray-400'
                      }`}
                      style={{ width: `${option.percentage}%` }}
                    >
                      <span className="text-xs text-white font-medium">
                        {option.votes} vote{option.votes !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                // Voting View
                <button
                  onClick={() => castVote(option.id)}
                  disabled={voting || !session}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all text-left font-medium text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {option.text}
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Poll Info */}
      <div className="flex items-center justify-between text-sm text-gray-600 pt-3 border-t border-gray-200">
        <span>
          {pollData.totalVotes} vote{pollData.totalVotes !== 1 ? 's' : ''}
        </span>
        <span className={isExpired ? 'text-red-600 font-medium' : ''}>
          {getTimeRemaining()}
        </span>
      </div>

      {!session && !showResults && (
        <div className="mt-3 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
          Sign in to vote on this poll
        </div>
      )}
    </div>
  )
}
