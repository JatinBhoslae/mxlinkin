'use client'

import { useState, useEffect } from 'react'
import { CheckCircle2, Circle, AlertCircle } from 'lucide-react'

interface ProfileCompleteness {
  score: number
  items: {
    id: string
    label: string
    completed: boolean
    weight: number
  }[]
}

export function ProfileCompletenessWidget({ userId }: { userId: string }) {
  const [data, setData] = useState<ProfileCompleteness | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCompleteness()
  }, [userId])

  const fetchCompleteness = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/users/${userId}/completeness`)
      const result = await response.json()
      setData(result)
    } catch (error) {
      console.error('Failed to fetch profile completeness:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="h-6 bg-gray-200 rounded w-1/2 mb-4 animate-pulse"></div>
        <div className="h-3 bg-gray-200 rounded w-full animate-pulse"></div>
      </div>
    )
  }

  if (!data) return null

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-100'
    if (score >= 50) return 'bg-yellow-100'
    return 'bg-red-100'
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className={`${getScoreBg(data.score)} rounded-full p-3`}>
          {data.score >= 80 ? (
            <CheckCircle2 className={`w-6 h-6 ${getScoreColor(data.score)}`} />
          ) : (
            <AlertCircle className={`w-6 h-6 ${getScoreColor(data.score)}`} />
          )}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">Profile Strength</h3>
          <p className="text-sm text-gray-600">
            {data.score >= 80
              ? 'All-Star'
              : data.score >= 50
              ? 'Intermediate'
              : 'Beginner'}
          </p>
        </div>
        <div className={`text-3xl font-bold ${getScoreColor(data.score)}`}>
          {data.score}%
        </div>
      </div>

      <div className="mb-6">
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              data.score >= 80
                ? 'bg-green-600'
                : data.score >= 50
                ? 'bg-yellow-600'
                : 'bg-red-600'
            }`}
            style={{ width: `${data.score}%` }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {data.items.map((item) => (
          <div key={item.id} className="flex items-center gap-3">
            {item.completed ? (
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-gray-400 flex-shrink-0" />
            )}
            <span
              className={`flex-1 text-sm ${
                item.completed ? 'text-gray-600 line-through' : 'text-gray-900'
              }`}
            >
              {item.label}
            </span>
            <span className="text-xs text-gray-500">+{item.weight}%</span>
          </div>
        ))}
      </div>

      {data.score < 100 && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            <strong>Tip:</strong> Complete your profile to increase visibility to recruiters
            and hiring managers.
          </p>
        </div>
      )}
    </div>
  )
}
