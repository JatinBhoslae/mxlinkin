'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BarChart3, Plus, Trash2, Calendar, Users, TrendingUp } from 'lucide-react'

interface PollOption {
  id: string;
  text: string;
}

export function CreatePollClient() {
  const router = useRouter()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<PollOption[]>([
    { id: '1', text: '' }, { id: '2', text: '' }
  ])
  const [duration, setDuration] = useState<'1day' | '3days' | '1week' | '2weeks'>('1week')
  const [allowMultiple, setAllowMultiple] = useState(false)
  const [showResults, setShowResults] = useState<'after_vote' | 'before_vote'>('after_vote')
  const [publishing, setPublishing] = useState(false)

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, { id: Date.now().toString(), text: '' }])
    }
  }

  const removeOption = (id: string) => {
    if (options.length > 2) {
      setOptions(options.filter(opt => opt.id !== id))
    }
  }

  const updateOption = (id: string, text: string) => {
    setOptions(options.map(opt => opt.id === id ? { ...opt, text } : opt))
  }

  const handlePublish = async () => {
    if (!question.trim() || options.some(opt => !opt.text.trim())) {
      alert('Please fill in all fields')
      return
    }

    try {
      setPublishing(true)
      await new Promise(resolve => setTimeout(resolve, 1500))
      router.push('/feed')
    } catch (error) {
      console.error('Failed to publish poll:', error)
      alert('Failed to publish poll')
    } finally {
      setPublishing(false)
    }
  }

  const isValid = question.trim() && options.every(opt => opt.text.trim())

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-blue-700" />
          Create a Poll
        </h1>
        <p className="text-gray-600">Engage your network with a quick poll</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Poll Creator */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            {/* Question */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Poll Question *
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What would you like to ask?"
                maxLength={150}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-sm text-gray-500 mt-1">
                {question.length}/150 characters
              </p>
            </div>

            {/* Options */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Poll Options *
              </label>
              <div className="space-y-3">
                {options.map((option, index) => (
                  <div key={option.id} className="flex items-center gap-2">
                    <span className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-semibold text-sm">
                      {index + 1}
                    </span>
                    <input
                      type="text"
                      value={option.text}
                      onChange={(e) => updateOption(option.id, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      maxLength={80}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {options.length > 2 && (
                      <button
                        onClick={() => removeOption(option.id)}
                        className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {options.length < 10 && (
                <button
                  onClick={addOption}
                  className="mt-3 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Option ({options.length}/10)
                </button>
              )}
            </div>

            {/* Duration */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Poll Duration
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {([
                  { value: '1day', label: '1 Day' },
                  { value: '3days', label: '3 Days' },
                  { value: '1week', label: '1 Week' },
                  { value: '2weeks', label: '2 Weeks' }
                ] as const).map(({ value, label }) => (
                  <button
                    key={value}
                    onClick={() => setDuration(value)}
                    className={`px-4 py-3 rounded-lg font-semibold transition ${
                      duration === value
                        ? 'bg-blue-700 hover:bg-blue-800 text-white'
                        : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Settings */}
            <div className="space-y-4 pt-6 border-t border-gray-200">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowMultiple}
                  onChange={(e) => setAllowMultiple(e.target.checked)}
                  className="w-5 h-5 text-blue-700 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <p className="font-semibold text-gray-900">Allow multiple selections</p>
                  <p className="text-sm text-gray-600">Let voters choose more than one option</p>
                </div>
              </label>

              <div>
                <p className="font-semibold text-gray-900 mb-2">Show results</p>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="showResults"
                      checked={showResults === 'after_vote'}
                      onChange={() => setShowResults('after_vote')}
                      className="w-4 h-4 text-blue-700 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-gray-900">After voting</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="showResults"
                      checked={showResults === 'before_vote'}
                      onChange={() => setShowResults('before_vote')}
                      className="w-4 h-4 text-blue-700 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-gray-900">Before voting</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => router.back()}
              className="px-6 py-3 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handlePublish}
              disabled={!isValid || publishing}
              className="flex-1 px-6 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg font-semibold transition"
            >
              {publishing ? 'Publishing...' : 'Publish Poll'}
            </button>
          </div>
        </div>

        {/* Preview/Tips */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-700" />
              Poll Tips
            </h3>
            <ul className="space-y-3 text-sm text-gray-700">
              <li className="flex gap-2">
                <span className="text-blue-700">•</span>
                <span>Keep your question clear and concise</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-700">•</span>
                <span>Provide balanced and diverse options</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-700">•</span>
                <span>Consider including an "Other" option</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-700">•</span>
                <span>1 week is the most popular duration</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-700">•</span>
                <span>Polls with 3-5 options get the most engagement</span>
              </li>
            </ul>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <h4 className="font-bold text-gray-900 mb-3">Preview</h4>
              {question ? (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="font-semibold text-gray-900 mb-3">{question}</p>
                  <div className="space-y-2">
                    {options.filter(opt => opt.text.trim()).map((opt, idx) => (
                      <div key={opt.id} className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-700">
                        {opt.text}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-3 text-xs text-gray-600">
                    <Calendar className="w-3 h-3" />
                    <span>Ends in {duration === '1day' ? '1 day' : duration === '3days' ? '3 days' : duration === '1week' ? '1 week' : '2 weeks'}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 italic">
                  Your poll preview will appear here
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
