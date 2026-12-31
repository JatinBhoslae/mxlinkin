'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'

interface InmailMessage {
  id: string,
  recipientId: string,
  messageContent: string,
  createdAt: string,
  status: 'pending' | 'sent' | 'read',
  recipient: {
    id: string,
    name: string
    photoUrl?: string
    headline?: string
  }
}

interface InmailCredits {
  totalCredits: number,
  usedCredits: number,
  availableCredits: number,
  monthlyAllowance: number,
  resetDate: string,
  messages: InmailMessage[]
}

export function InmailClient() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [credits, setCredits] = useState<InmailCredits | null>(null)
  const [messages, setMessages] = useState<InmailMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [showSendModal, setShowSendModal] = useState(false)
  const [selectedTab, setSelectedTab] = useState<'sent' | 'compose'>('sent')
  const [formData, setFormData] = useState({
    recipientId: '',
    recipientSearch: '',
    subject: '',
    message: ''
  })
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (status === 'loading') return
    if (status === 'unauthenticated' || !session) {
      router.push('/auth/signin')
      return
    }

    fetchInmailData()
  }, [session, status, router])

  const fetchInmailData = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/inmail/credits')
      if (!response.ok) throw new Error('Failed to fetch InMail data')

      const data = await response.json()
      setCredits(data)
      setMessages(data.messages || [])
    } catch (error) {
      showToast('Failed to load InMail data', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleRecipientSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setFormData({ ...formData, recipientSearch: value })

    if (value.length < 2) {
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      const response = await fetch(`/api/search/users?q=${encodeURIComponent(value)}&limit=10`)
      const data = await response.json()
      setSearchResults(data.results || [])
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setSearching(false)
    }
  }

  const handleSendInmail = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.recipientId) {
      showToast('Please select a recipient', 'error')
      return
    }

    if (!formData.message.trim()) {
      showToast('Please enter a message', 'error')
      return
    }

    if (!credits || credits.availableCredits < 1) {
      showToast('You don\'t have enough InMail credits', 'error')
      return
    }

    try {
      const response = await fetch('/api/inmail/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: formData.recipientId,
          subject: formData.subject,
          messageContent: formData.message
        })
      })

      if (!response.ok) throw new Error('Failed to send InMail')

      showToast('InMail sent successfully!', 'success')
      setFormData({ recipientId: '', recipientSearch: '', subject: '', message: '' })
      setShowSendModal(false)
      fetchInmailData()
    } catch (error) {
      showToast('Failed to send InMail', 'error')
    }
  }

  const getPricePerCredit = () => credits && credits.monthlyAllowance > 0 
    ? (9.99 / (credits.monthlyAllowance || 1)).toFixed(2)
    : '0.99'

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6 flex justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600"></div>
      </div>
    )
  }

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <Link 
          href="/premium"
          className="text-blue-700 hover:underline flex items-center gap-2 mb-4 text-sm font-semibold"
        >
          ← Back to Premium
        </Link>
        <h1 className="text-2xl font-semibold text-gray-900">InMail</h1>
        <p className="text-gray-600 mt-2">Send direct messages to anyone on MXLinkin</p>
      </div>

      {/* Credits Card */}
      {credits && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900 mb-4">Your InMail Credits</h2>
              <div className="grid grid-cols-3 gap-6">
                <div>
                  <div className="text-gray-600 text-sm">Available</div>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">{credits.availableCredits}</div>
                </div>
                <div>
                  <div className="text-gray-600 text-sm">Used This Month</div>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">{credits.usedCredits}</div>
                </div>
                <div>
                  <div className="text-gray-600 text-sm">Monthly Allowance</div>
                  <div className="text-2xl font-semibold text-gray-900 mt-1">{credits.monthlyAllowance}</div>
                </div>
              </div>
            </div>
            <button
              onClick={() => router.push('/premium/inmail/buy-credits')}
              className="px-6 py-2 bg-blue-700 text-white rounded-full font-semibold hover:bg-blue-800 transition-colors text-sm"
            >
              Buy More Credits
            </button>
          </div>
          <div className="mt-4 text-gray-500 text-sm">
            Resets on {new Date(credits.resetDate).toLocaleDateString()}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-gray-200">
        <button
          onClick={() => setSelectedTab('sent')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            selectedTab === 'sent'
              ? 'border-gray-900 text-gray-900'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Sent Messages
        </button>
        <button
          onClick={() => setSelectedTab('compose')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            selectedTab === 'compose'
              ? 'border-gray-900 text-gray-900'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Compose
        </button>
      </div>

      {/* Content */}
      {selectedTab === 'sent' ? (
        <div>
          <button
            onClick={() => setSelectedTab('compose')}
            className="px-6 py-2 bg-blue-700 text-white rounded-full font-semibold hover:bg-blue-800 mb-6 text-sm"
          >
            + Send New InMail
          </button>

          {messages.length > 0 ? (
            <div className="space-y-3">
              {messages.map((msg) => (
                <InmailMessageCard key={msg.id} message={msg} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <p className="text-gray-600">No InMails sent yet</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <form onSubmit={handleSendInmail} className="space-y-6">
            {/* Recipient Search */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Send to
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search for people..."
                  value={formData.recipientSearch}
                  onChange={handleRecipientSearch}
                  className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:ring-2 focus:ring-blue-200 focus:border-transparent"
                />
                {searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 border-t-0 rounded-b-lg shadow-lg z-10">
                    {searchResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            recipientId: user.id,
                            recipientSearch: user.name
                          })
                          setSearchResults([])
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-gray-100 border-b border-gray-200 flex items-center gap-3"
                      >
                        {user.photoUrl && (
                          <img
                            src={user.photoUrl}
                            alt={user.name}
                            className="w-8 h-8 rounded-full"
                          />
                        )}
                        <div>
                          <div className="font-semibold text-gray-900">{user.name}</div>
                          <div className="text-sm text-gray-600">{user.headline}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {searching && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                  </div>
                )}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Subject (optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Let's connect about marketing"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:ring-2 focus:ring-blue-200 focus:border-transparent"
              />
            </div>

            {/* Message */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Your Message (required)
              </label>
              <textarea
                placeholder="Write your message here... (max 500 characters)"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                maxLength={500}
                rows={6}
                className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 focus:ring-2 focus:ring-blue-200 focus:border-transparent resize-none"
              />
              <div className="text-xs text-gray-500 mt-1">
                {formData.message.length}/500 characters
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                💡 <strong>Tip:</strong> Personalize your message and mention why you're reaching out.
                Users are more likely to respond to relevant InMails.
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setSelectedTab('sent')
                  setFormData({ recipientId: '', recipientSearch: '', subject: '', message: '' })
                }}
                className="px-6 py-2 border border-gray-300 text-gray-900 rounded-full font-semibold hover:bg-gray-50 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!formData.recipientId || !formData.message.trim() || (credits?.availableCredits || 0) < 1}
                className="px-6 py-2 bg-blue-700 text-white rounded-full font-semibold hover:bg-blue-800 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm"
              >
                Send InMail (1 credit)
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}

function InmailMessageCard({ message }: { message: InmailMessage }) {
  const statusConfig = {
    pending: { color: 'bg-yellow-100', text: 'text-yellow-800', label: 'Pending' },
    sent: { color: 'bg-blue-100', text: 'text-blue-800', label: 'Sent' },
    read: { color: 'bg-green-100', text: 'text-green-800', label: 'Read' }
  }

  const status = statusConfig[message.status]

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start gap-4">
        {message.recipient.photoUrl && (
          <img
            src={message.recipient.photoUrl}
            alt={message.recipient.name}
            className="w-12 h-12 rounded-full object-cover"
          />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="font-semibold text-gray-900">{message.recipient.name}</h3>
              {message.recipient.headline && (
                <p className="text-sm text-gray-600">{message.recipient.headline}</p>
              )}
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${status.color} ${status.text}`}>
              {status.label}
            </span>
          </div>
          <p className="text-gray-700 mb-2">{message.messageContent}</p>
          <div className="text-xs text-gray-500">
            {new Date(message.createdAt).toLocaleDateString()} at {new Date(message.createdAt).toLocaleTimeString()}
          </div>
        </div>
      </div>
    </div>
  )
}
