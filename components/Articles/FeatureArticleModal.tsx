'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'

interface Article {
  id: string
  title: string
  coverImage?: string
  excerpt: string
}

interface FeatureArticleModalProps {
  article: Article
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function FeatureArticleModal({ article, isOpen, onClose, onSuccess }: FeatureArticleModalProps) {
  const { showToast } = useToast()

  const [duration, setDuration] = useState<number>(7)
  const [budget, setBudget] = useState<number>(50)
  const [targeting, setTargeting] = useState({
    industries: [] as string[],
    jobFunctions: [] as string[],
    seniority: [] as string[],
    locations: [] as string[]
  })
  const [featuring, setFeaturing] = useState(false)

  const budgetOptions = [
    { value: 25, label: '$25', reach: '1K-2K' },
    { value: 50, label: '$50', reach: '3K-5K' },
    { value: 100, label: '$100', reach: '8K-12K' },
    { value: 250, label: '$250', reach: '20K-30K' },
    { value: 500, label: '$500', reach: '50K-75K' }
  ]

  const durationOptions = [
    { value: 1, label: '1 day' },
    { value: 3, label: '3 days' },
    { value: 7, label: '7 days' },
    { value: 14, label: '14 days' },
    { value: 30, label: '30 days' }
  ]

  const handleFeature = async () => {
    try {
      setFeaturing(true)

      const response = await fetch(`/api/articles/${article.id}/feature`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duration,
          budget,
          targeting
        })
      })

      if (!response.ok) {
        throw new Error('Failed to feature article')
      }

      onSuccess()
    } catch (error) {
      console.error('Failed to feature article:', error)
      showToast('Failed to feature article', 'error')
    } finally {
      setFeaturing(false)
    }
  }

  if (!isOpen) return null

  const selectedBudgetOption = budgetOptions.find(opt => opt.value === budget)
  const estimatedReach = selectedBudgetOption?.reach || 'N/A'
  const costPerDay = (budget / duration).toFixed(2)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Feature Article</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Article Preview */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex gap-4">
              {article.coverImage && (
                <img
                  src={article.coverImage}
                  alt={article.title}
                  className="w-20 h-20 object-cover rounded"
                />
              )}
              <div>
                <h3 className="font-bold text-gray-900 mb-1">{article.title}</h3>
                <p className="text-sm text-gray-600 line-clamp-2">{article.excerpt}</p>
              </div>
            </div>
          </div>

          {/* Duration Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Campaign Duration</label>
            <div className="grid grid-cols-5 gap-2">
              {durationOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setDuration(option.value)}
                  className={`px-4 py-3 text-sm font-medium rounded-lg border-2 transition-all ${
                    duration === option.value
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Budget Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Budget</label>
            <div className="grid grid-cols-5 gap-2">
              {budgetOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setBudget(option.value)}
                  className={`px-4 py-3 text-sm font-medium rounded-lg border-2 transition-all ${
                    budget === option.value
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div>{option.label}</div>
                  <div className="text-xs mt-1 opacity-75">{option.reach}</div>
                </button>
              ))}
            </div>
            <p className="text-sm text-gray-600 mt-2">
              Estimated reach: <span className="font-medium">{estimatedReach}</span> professionals
            </p>
          </div>

          {/* Campaign Summary */}
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h3 className="font-semibold text-blue-900 mb-3">Campaign Summary</h3>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-blue-700 mb-1">Total Budget</p>
                <p className="text-2xl font-bold text-blue-900">${budget}</p>
              </div>
              <div>
                <p className="text-blue-700 mb-1">Duration</p>
                <p className="text-2xl font-bold text-blue-900">{duration} {duration === 1 ? 'day' : 'days'}</p>
              </div>
              <div>
                <p className="text-blue-700 mb-1">Cost per Day</p>
                <p className="text-2xl font-bold text-blue-900">${costPerDay}</p>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200 flex gap-3">
            <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="text-sm text-amber-900">
              <p className="font-medium mb-1">How it works:</p>
              <ul className="list-disc list-inside space-y-1 text-amber-800">
                <li>Your article will appear in feeds of targeted professionals</li>
                <li>You'll get detailed analytics and engagement metrics</li>
                <li>You can pause or resume the campaign anytime</li>
                <li>Unused budget is automatically refunded</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleFeature}
            disabled={featuring}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {featuring ? 'Featuring...' : `Feature for $${budget}`}
          </button>
        </div>
      </div>
    </div>
  )
}
