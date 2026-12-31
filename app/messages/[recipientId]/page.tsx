'use client'

export const dynamic = 'force-dynamic'

import { useParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { LiveChat } from '@/components/live-chat'
import { ConversationList } from '@/components/conversation-list'

interface User {
  id: string,
  name: string,
  email: string
  image?: string
}

export default function MessagesPage() {
  const params = useParams()
  const recipientId = params?.recipientId as string
  const [recipientInfo, setRecipientInfo] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!recipientId) {
      setLoading(false)
      return
    }

    const fetchRecipient = async () => {
      try {
        const response = await fetch(`/api/users/${recipientId}`)
        const data = await response.json()
        setRecipientInfo(data.user)
      } catch (error) {
        console.error('Failed to fetch recipient:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchRecipient()
  }, [recipientId])

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Messaging</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Conversation List */}
          <div>
            <ConversationList />
          </div>

          {/* Chat Area */}
          <div className="md:col-span-2">,
            {recipientId && recipientInfo && !loading ? (
              <LiveChat
                recipientId={recipientId}
                recipientName={recipientInfo.name}
                conversationId={`${recipientId}`}
              />
            ) : recipientId ? (
              <div className="bg-white rounded-lg border border-gray-200 h-[600px] flex items-center justify-center">
                <p className="text-gray-500">Loading conversation...</p>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 h-[600px] flex items-center justify-center">
                <div className="text-center">
                  <p className="text-gray-500 text-lg">Select a conversation to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
