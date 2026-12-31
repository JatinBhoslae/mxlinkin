'use client'

import { useEffect, useState } from 'react'
import { Send, Crown, X } from 'lucide-react'

interface InMailComposerProps {
  recipientId: string
  recipientName: string
  onClose: () => void
  onSent: () => void
}

export function InMailComposer({
  recipientId,
  recipientName,
  onClose,
  onSent,
}: InMailComposerProps) {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [credits, setCredits] = useState(0)

  useEffect(() => {
    let isMounted = true

    const loadCredits = async () => {
      try {
        const response = await fetch('/api/premium/inmail')
        if (!response.ok) return
        const data = await response.json()
        if (isMounted) {
          const available = typeof data.availableCredits === 'number'
            ? data.availableCredits
            : (typeof data.available === 'number' ? data.available : 0)
          setCredits(available)
        }
      } catch (error) {
        console.error('Failed to load InMail credits:', error)
      }
    }

    loadCredits()

    return () => {
      isMounted = false
    }
  }, [])

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) return

    setSending(true)
    try {
      const response = await fetch('/api/premium/inmail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId,
          subject,
          message,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        if (data?.credits && typeof data.credits.availableCredits === 'number') {
          setCredits(data.credits.availableCredits)
        }
        onSent()
        onClose()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to send InMail')
      }
    } catch (error) {
      console.error('Failed to send InMail:', error)
      alert('Failed to send InMail')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-yellow-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="w-6 h-6 text-white" />
              <div>
                <h2 className="text-xl font-semibold text-white">Send Premium InMail</h2>
                <p className="text-amber-100 text-sm">To: {recipientName}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-white hover:text-amber-100">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Credits */}
        <div className="px-6 py-3 bg-amber-50 border-b border-amber-200">
          <div className="flex items-center justify-between text-sm">
            <span className="text-amber-900">
              InMail Credits: <strong>{credits} remaining</strong>
            </span>
            <a href="/premium" className="text-amber-600 hover:text-amber-700 font-medium">
              Get more credits
            </a>
          </div>
        </div>

        {/* Form */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subject <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="What's this about?"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-amber-500"
              maxLength={100}
            />
            <p className="text-xs text-gray-500 mt-1">{subject.length}/100 characters</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message <span className="text-red-500">*</span>
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a personalized message..."
              rows={8}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-amber-500 resize-none"
              maxLength={1900}
            />
            <p className="text-xs text-gray-500 mt-1">{message.length}/1900 characters</p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">💡 InMail Tips</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Keep it concise and personalized</li>
              <li>• Mention why you&apos;re reaching out</li>
              <li>• Include a clear call-to-action</li>
              <li>• Proofread before sending</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={!subject.trim() || !message.trim() || sending || credits === 0}
            className="px-8 py-2 bg-gradient-to-r from-amber-500 to-yellow-600 text-white rounded-lg hover:from-amber-600 hover:to-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send InMail'}
          </button>
        </div>
      </div>
    </div>
  )
}
