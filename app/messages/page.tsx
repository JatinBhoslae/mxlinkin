'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Search, MessageCircle, MoreVertical, Send, Smile, Paperclip, Phone, Video, Crown } from 'lucide-react'
import Link from 'next/link'
import { CallModal, type CallType } from '@/components/CallModal'

interface Conversation {
  id: string,
  userId: string,
  userName: string,
  userHeadline: string
  userImage?: string,
  lastMessage: string,
  lastMessageTime: Date,
  unreadCount: number,
  isOnline: boolean
}

interface Message {
  id: string,
  content: string,
  senderId: string,
  timestamp: Date,
  read: boolean
}

export default function MessagesPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Calls feature
  const [activeCall, setActiveCall] = useState<{ type: CallType } | null>(null)
  const [callsEnabled, setCallsEnabled] = useState(true)
  const [canUseCalls, setCanUseCalls] = useState(true)
  const [callsPremiumOnly, setCallsPremiumOnly] = useState(false)

  useEffect(() => {
    fetch('/api/feature-flags/calls')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d) {
          setCallsEnabled(d.enabled)
          setCanUseCalls(d.canUse)
          setCallsPremiumOnly(d.premiumOnly)
        }
      })
      .catch(() => {/* fail open */})
  }, [])

  useEffect(() => {
    fetchConversations()
  }, [])

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id)
    }
  }, [selectedConversation])

  const fetchConversations = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/conversations')
      
      if (!response.ok) {
        throw new Error('Failed to fetch conversations')
      }

      const data = await response.json()
      const formattedConversations: Conversation[] = data.conversations.map((conv: any) => ({
        id: conv.id,
        userId: conv.participantId,
        userName: conv.participantName,
        userHeadline: '', // Will be fetched from profile if needed
        userImage: conv.participantImage,
        lastMessage: conv.lastMessage || '',
        lastMessageTime: conv.lastMessageTime ? new Date(conv.lastMessageTime) : new Date(),
        unreadCount: conv.unreadCount || 0,
        isOnline: conv.isOnline || false
      }))

      setConversations(formattedConversations)
      if (formattedConversations.length > 0) {
        setSelectedConversation(formattedConversations[0])
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
    } finally {
      setLoading(false)
    }
  }
  const fetchMessages = async (conversationId: string) => {
    try {
      const response = await fetch(`/api/messages/${conversationId}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch messages')
      }

      const data = await response.json()
      const formattedMessages: Message[] = data.conversation.messages.map((msg: any) => ({
        id: msg.id,
        content: msg.content,
        senderId: msg.senderId,
        timestamp: new Date(msg.createdAt),
        read: msg.status === 'READ'
      }))

      setMessages(formattedMessages)
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !session?.user?.id) return

    const tempMessage: Message = {
      id: `temp-${Date.now()}`,
      content: newMessage,
      senderId: session.user.id,
      timestamp: new Date(),
      read: false
    }

    // Optimistic update
    setMessages([...messages, tempMessage])
    const messageContent = newMessage
    setNewMessage('')

    try {
      const response = await fetch(`/api/messages/${selectedConversation.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: messageContent })
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      const data = await response.json()
      
      // Replace temp message with real message
      setMessages(prev => 
        prev.map(msg => msg.id === tempMessage.id ? {
          id: data.message.id,
          content: data.message.content,
          senderId: data.message.senderId,
          timestamp: new Date(data.message.createdAt),
          read: false
        } : msg)
      )

      // Update conversation last message
      setConversations(conversations.map(c =>
        c.id === selectedConversation.id
          ? { ...c, lastMessage: messageContent, lastMessageTime: new Date() }
          : c
      ))
    } catch (error) {
      console.error('Failed to send message:', error)
      // Revert optimistic update
      setMessages(prev => prev.filter(msg => msg.id !== tempMessage.id))
      setNewMessage(messageContent)
    }
  }

  const startCall = (type: CallType) => {
    if (!selectedConversation || !callsEnabled) return
    setActiveCall({ type })
  }

  const openConversationProfile = () => {
    if (!selectedConversation) return
    router.push(`/profile/${selectedConversation.userId}`)
  }

  const handleEmojiInsert = () => {
    setNewMessage((prev) => `${prev}🙂`)
  }

  const handleAttachmentSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setNewMessage((prev) => `${prev}${prev ? ' ' : ''}[Attachment: ${file.name}]`)
    }
    event.currentTarget.value = ''
  }

  const filteredConversations = conversations.filter(c =>
    c.userName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 h-[calc(100vh-64px)] flex">
            <div className="w-80 bg-white border-r border-gray-200 animate-pulse">
              <div className="p-4 space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-gray-200 rounded"></div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 h-[calc(100vh-64px)] flex">
          {/* Conversations List */}
          <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Messaging</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search messages..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto">
              {filteredConversations.map(conversation => (
                <button
                  key={conversation.id}
                  onClick={() => setSelectedConversation(conversation)}
                  className={`w-full p-4 border-b border-gray-200 hover:bg-gray-50 transition text-left ${
                    selectedConversation?.id === conversation.id
                      ? 'bg-blue-50'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="relative flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                        {conversation.userName.charAt(0)}
                      </div>
                      {conversation.isOnline && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-gray-900 text-sm truncate">
                          {conversation.userName}
                        </h3>
                        <span className="text-xs text-gray-500">
                          {formatTime(conversation.lastMessageTime)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 truncate mb-1">
                        {conversation.userHeadline}
                      </p>
                      <div className="flex items-center justify-between">
                        <p className={`text-sm truncate ${
                          conversation.unreadCount > 0
                            ? 'font-semibold text-gray-900'
                            : 'text-gray-600'
                        }`}>
                          {conversation.lastMessage}
                        </p>
                        {conversation.unreadCount > 0 && (
                          <span className="ml-2 bg-blue-700 text-white text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chat Area */}
          {selectedConversation ? (
            <div className="flex-1 flex flex-col bg-white">
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                      {selectedConversation.userName.charAt(0)}
                    </div>
                    {selectedConversation.isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  <div>
                    <Link href={`/profiles/${selectedConversation.userId}`}>
                      <h3 className="font-bold text-gray-900 hover:text-blue-700 transition">
                        {selectedConversation.userName}
                      </h3>
                    </Link>
                    <p className="text-xs text-gray-600">
                      {selectedConversation.isOnline ? 'Active now' : 'Offline'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {callsEnabled && canUseCalls && (
                    <>
                      <button onClick={() => startCall('audio')} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" title="Start audio call">
                        <Phone className="w-5 h-5" />
                      </button>
                      <button onClick={() => startCall('video')} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" title="Start video call">
                        <Video className="w-5 h-5" />
                      </button>
                    </>
                  )}
                  {callsEnabled && callsPremiumOnly && !canUseCalls && (
                    <Link href="/premium" className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition" title="Upgrade to use calls">
                      <Crown className="w-3.5 h-3.5" />
                      Upgrade for calls
                    </Link>
                  )}
                  <button onClick={openConversationProfile} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" title="View profile">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={`flex ${message.senderId === 'me' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-md ${
                      message.senderId === 'me'
                        ? 'bg-blue-700 text-white'
                        : 'bg-gray-100 text-gray-900'
                    } rounded-lg px-4 py-2`}>
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-xs mt-1 ${
                        message.senderId === 'me'
                          ? 'text-blue-200'
                          : 'text-gray-500'
                      }`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-gray-200">
                <div className="flex items-center gap-2">
                  <button onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" title="Attach file">
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <button onClick={handleEmojiInsert} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition" title="Insert emoji">
                    <Smile className="w-5 h-5" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleAttachmentSelect}
                  />
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Write a message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="p-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-white">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium">Select a conversation to start messaging</p>
              </div>
            </div>
          )}
        </main>
      </div>
      {activeCall && selectedConversation && (
        <CallModal
          recipientId={selectedConversation.userId}
          recipientName={selectedConversation.userName}
          callType={activeCall.type}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  )
}
