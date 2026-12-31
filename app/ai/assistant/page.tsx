'use client'

import { useState } from 'react'
import { Sparkles } from 'lucide-react'

export default function AIAssistantPage() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])

  const generate = async () => {
    if (!prompt.trim()) return

    setLoading(true)
    try {
      const response = await fetch('/api/messaging/ai/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageContent: prompt }),
      })

      const data = await response.json()
      setSuggestions(data.suggestions || [])
    } catch (error) {
      console.error('Failed to generate suggestions:', error)
      setSuggestions([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-3xl mx-auto px-4 space-y-4">
        <header className="bg-white rounded-lg border border-gray-200 p-5">
          <h1 className="text-xl font-semibold text-gray-900 inline-flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            AI Assistant
          </h1>
          <p className="text-sm text-gray-600 mt-1">Generate compose and reply suggestions for posts and messages.</p>
        </header>

        <section className="bg-white rounded-lg border border-gray-200 p-5">
          <label className="block text-sm font-medium text-gray-800 mb-2">What are you trying to write?</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Example: follow-up message after a networking chat"
            className="w-full min-h-36 px-3 py-2 border border-gray-300 rounded text-sm"
          />
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={generate}
              disabled={loading || !prompt.trim()}
              className="px-4 py-2 rounded-full bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60"
            >
              {loading ? 'Generating...' : 'Generate Suggestions'}
            </button>
            <button
              onClick={() => {
                setPrompt('')
                setSuggestions([])
              }}
              className="px-4 py-2 rounded-full bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200"
            >
              Clear
            </button>
          </div>
        </section>

        <section className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Suggestions</h2>
          {suggestions.length === 0 ? (
            <p className="text-sm text-gray-600">No suggestions yet.</p>
          ) : (
            <ul className="space-y-2">
              {suggestions.map((item, index) => (
                <li key={`${item}-${index}`} className="px-3 py-2 bg-gray-50 border border-gray-100 rounded text-sm text-gray-800">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
