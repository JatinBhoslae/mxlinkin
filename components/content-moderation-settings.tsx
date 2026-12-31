'use client'

import { useState } from 'react'
import { Shield, AlertTriangle, Ban, Eye } from 'lucide-react'

interface ModerationRule {
  id: string
  name: string
  description: string
  enabled: boolean
  severity: 'low' | 'medium' | 'high'
}

const defaultRules: ModerationRule[] = [
  {
    id: 'spam',
    name: 'Spam Detection',
    description: 'Automatically flag posts with repetitive content or suspicious links',
    enabled: true,
    severity: 'high',
  },
  {
    id: 'profanity',
    name: 'Profanity Filter',
    description: 'Block or flag posts containing inappropriate language',
    enabled: true,
    severity: 'medium',
  },
  {
    id: 'harassment',
    name: 'Harassment Detection',
    description: 'Identify potentially harassing or bullying content',
    enabled: true,
    severity: 'high',
  },
  {
    id: 'misinformation',
    name: 'Misinformation Check',
    description: 'Flag posts that may contain false or misleading information',
    enabled: false,
    severity: 'medium',
  },
  {
    id: 'nsfw',
    name: 'NSFW Content',
    description: 'Block inappropriate images and videos',
    enabled: true,
    severity: 'high',
  },
]

export function ContentModerationSettings() {
  const [rules, setRules] = useState(defaultRules)
  const [bannedWords, setBannedWords] = useState<string[]>(['example', 'test'])
  const [newWord, setNewWord] = useState('')

  const toggleRule = (ruleId: string) => {
    setRules(rules.map((rule) => (rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule)))
  }

  const addBannedWord = () => {
    if (newWord.trim() && !bannedWords.includes(newWord.trim().toLowerCase())) {
      setBannedWords([...bannedWords, newWord.trim().toLowerCase()])
      setNewWord('')
    }
  }

  const removeBannedWord = (word: string) => {
    setBannedWords(bannedWords.filter((w) => w !== word))
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-800'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Content Moderation</h1>
        </div>
        <p className="text-gray-600">Configure automated content filtering and moderation rules</p>
      </div>

      {/* Moderation Rules */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Moderation Rules</h2>
        <div className="space-y-4">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex items-start justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <div className="flex items-start gap-4 flex-1">
                <div className="mt-1">
                  {rule.severity === 'high' ? (
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  ) : (
                    <Eye className="w-5 h-5 text-gray-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{rule.name}</h3>
                    <span className={`text-xs px-2 py-1 rounded-full ${getSeverityColor(rule.severity)}`}>
                      {rule.severity}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{rule.description}</p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => toggleRule(rule.id)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Banned Words */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Ban className="w-5 h-5 text-red-600" />
          <h2 className="text-xl font-semibold text-gray-900">Banned Words</h2>
        </div>

        <div className="mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addBannedWord()}
              placeholder="Add a word or phrase..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={addBannedWord}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {bannedWords.map((word) => (
            <div
              key={word}
              className="bg-red-100 text-red-800 px-3 py-1 rounded-full flex items-center gap-2 text-sm"
            >
              <span>{word}</span>
              <button
                onClick={() => removeBannedWord(word)}
                className="hover:text-red-900"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {bannedWords.length === 0 && (
          <p className="text-gray-500 text-sm text-center py-8">
            No banned words configured
          </p>
        )}
      </div>

      {/* Info */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          <strong>Note:</strong> Changes to moderation rules take effect immediately. Posts flagged
          by these rules will be sent to the moderation queue for review.
        </p>
      </div>
    </div>
  )
}
