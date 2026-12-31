'use client'

import { useState, useEffect } from 'react'
import { Zap, Send, ThumbsUp, Clock, Coffee, CheckCircle, XCircle, Info } from 'lucide-react'

interface SmartReply {
  id: string
  text: string
  category: 'GREETING' | 'ACKNOWLEDGMENT' | 'SCHEDULING' | 'POSITIVE' | 'NEGATIVE' | 'QUESTION' | 'CLOSING'
  icon: React.ReactNode
  color: string
}

interface Message {
  id: string
  content: string
  senderId: string
  timestamp: string
}

const SMART_REPLIES: SmartReply[] = [
  // Greetings
  { id: '1', text: 'Hi! Thanks for reaching out.', category: 'GREETING', icon: <ThumbsUp className="h-3 w-3" />, color: 'blue' },
  { id: '2', text: 'Hello! Great to hear from you.', category: 'GREETING', icon: <ThumbsUp className="h-3 w-3" />, color: 'blue' },
  
  // Acknowledgment
  { id: '3', text: 'Thanks for the update!', category: 'ACKNOWLEDGMENT', icon: <CheckCircle className="h-3 w-3" />, color: 'green' },
  { id: '4', text: 'Got it, thanks!', category: 'ACKNOWLEDGMENT', icon: <CheckCircle className="h-3 w-3" />, color: 'green' },
  { id: '5', text: 'Sounds good!', category: 'ACKNOWLEDGMENT', icon: <CheckCircle className="h-3 w-3" />, color: 'green' },
  
  // Scheduling
  { id: '6', text: 'Let me check my calendar and get back to you.', category: 'SCHEDULING', icon: <Clock className="h-3 w-3" />, color: 'purple' },
  { id: '7', text: 'That works for me! When would be a good time?', category: 'SCHEDULING', icon: <Clock className="h-3 w-3" />, color: 'purple' },
  { id: '8', text: 'Would next week work for you?', category: 'SCHEDULING', icon: <Clock className="h-3 w-3" />, color: 'purple' },
  
  // Positive
  { id: '9', text: "I'd be happy to help!", category: 'POSITIVE', icon: <ThumbsUp className="h-3 w-3" />, color: 'green' },
  { id: '10', text: "That's a great idea!", category: 'POSITIVE', icon: <ThumbsUp className="h-3 w-3" />, color: 'green' },
  { id: '11', text: "I'm interested! Tell me more.", category: 'POSITIVE', icon: <ThumbsUp className="h-3 w-3" />, color: 'green' },
  
  // Negative
  { id: '12', text: "I'm not available at that time, sorry.", category: 'NEGATIVE', icon: <XCircle className="h-3 w-3" />, color: 'red' },
  { id: '13', text: "That doesn't quite fit what I'm looking for.", category: 'NEGATIVE', icon: <XCircle className="h-3 w-3" />, color: 'red' },
  { id: '14', text: "I'll have to pass on this one.", category: 'NEGATIVE', icon: <XCircle className="h-3 w-3" />, color: 'red' },
  
  // Question
  { id: '15', text: 'Can you share more details?', category: 'QUESTION', icon: <Info className="h-3 w-3" />, color: 'yellow' },
  { id: '16', text: 'What are the next steps?', category: 'QUESTION', icon: <Info className="h-3 w-3" />, color: 'yellow' },
  { id: '17', text: 'Could we schedule a call to discuss?', category: 'QUESTION', icon: <Info className="h-3 w-3" />, color: 'yellow' },
  
  // Closing
  { id: '18', text: 'Looking forward to hearing from you!', category: 'CLOSING', icon: <Send className="h-3 w-3" />, color: 'blue' },
  { id: '19', text: 'Thanks again!', category: 'CLOSING', icon: <Send className="h-3 w-3" />, color: 'blue' },
  { id: '20', text: 'Have a great day!', category: 'CLOSING', icon: <Send className="h-3 w-3" />, color: 'blue' },
]

interface SmartRepliesUIProps {
  conversationId?: string
  lastMessage?: Message
  onSelectReply: (text: string) => void
  context?: 'job_inquiry' | 'networking' | 'follow_up' | 'general'
}

export function SmartRepliesUI({ conversationId, lastMessage, onSelectReply, context = 'general' }: SmartRepliesUIProps) {
  const [suggestedReplies, setSuggestedReplies] = useState<SmartReply[]>([])
  const [showAll, setShowAll] = useState(false)
  const [category, setCategory] = useState<string>('ALL')

  // Analyze last message and suggest contextual replies
  const analyzeSuggestions = () => {
    if (!lastMessage) {
      // Default suggestions
      setSuggestedReplies(SMART_REPLIES.slice(0, 4))
      return
    }

    const content = lastMessage.content.toLowerCase()
    const suggestions: SmartReply[] = []

    // Keyword-based matching
    if (content.includes('?') || content.includes('when') || content.includes('what') || content.includes('how')) {
      // Question detected - suggest informative/scheduling responses
      suggestions.push(
        ...SMART_REPLIES.filter((r) => r.category === 'QUESTION' || r.category === 'SCHEDULING').slice(0, 2)
      )
    }

    if (
      content.includes('thanks') ||
      content.includes('thank you') ||
      content.includes('appreciate') ||
      content.includes('great')
    ) {
      // Gratitude/positive - suggest acknowledgment
      suggestions.push(...SMART_REPLIES.filter((r) => r.category === 'ACKNOWLEDGMENT').slice(0, 2))
    }

    if (content.includes('schedule') || content.includes('meet') || content.includes('call') || content.includes('time')) {
      // Scheduling keywords
      suggestions.push(...SMART_REPLIES.filter((r) => r.category === 'SCHEDULING').slice(0, 2))
    }

    if (content.includes('job') || content.includes('position') || content.includes('opportunity')) {
      // Job-related
      suggestions.push(
        { id: 'j1', text: "I'm very interested in this opportunity!", category: 'POSITIVE', icon: <ThumbsUp className="h-3 w-3" />, color: 'green' },
        { id: 'j2', text: 'Could you share more details about the role?', category: 'QUESTION', icon: <Info className="h-3 w-3" />, color: 'yellow' }
      )
    }

    if (content.includes('coffee') || content.includes('chat') || content.includes('connect')) {
      // Networking
      suggestions.push(
        { id: 'n1', text: "I'd love to connect!", category: 'POSITIVE', icon: <Coffee className="h-3 w-3" />, color: 'green' },
        { id: 'n2', text: 'That sounds great! When works for you?', category: 'SCHEDULING', icon: <Clock className="h-3 w-3" />, color: 'purple' }
      )
    }

    // If no specific matches, use context-based suggestions
    if (suggestions.length === 0) {
      if (context === 'job_inquiry') {
        suggestions.push(
          { id: 'ctx1', text: 'Thank you for considering my application!', category: 'ACKNOWLEDGMENT', icon: <CheckCircle className="h-3 w-3" />, color: 'green' },
          { id: 'ctx2', text: 'When could we schedule a call?', category: 'SCHEDULING', icon: <Clock className="h-3 w-3" />, color: 'purple' },
          { id: 'ctx3', text: "I'm very excited about this opportunity.", category: 'POSITIVE', icon: <ThumbsUp className="h-3 w-3" />, color: 'green' }
        )
      } else if (context === 'networking') {
        suggestions.push(
          { id: 'ctx4', text: "Great to connect with you!", category: 'GREETING', icon: <ThumbsUp className="h-3 w-3" />, color: 'blue' },
          { id: 'ctx5', text: "I'd love to learn more about your work.", category: 'POSITIVE', icon: <ThumbsUp className="h-3 w-3" />, color: 'green' },
          { id: 'ctx6', text: 'Would you be open to a quick call?', category: 'QUESTION', icon: <Info className="h-3 w-3" />, color: 'yellow' }
        )
      } else {
        suggestions.push(...SMART_REPLIES.slice(0, 4))
      }
    }

    // Always add a closing option
    if (!suggestions.some((s) => s.category === 'CLOSING')) {
      suggestions.push(SMART_REPLIES.find((r) => r.category === 'CLOSING')!)
    }

    setSuggestedReplies(suggestions.slice(0, 5))
  }

  useEffect(() => {
    analyzeSuggestions()
  }, [lastMessage, context])

  const filteredReplies = category === 'ALL' 
    ? SMART_REPLIES 
    : SMART_REPLIES.filter((r) => r.category === category)

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
      green: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100',
      purple: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
      yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100',
      red: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100',
    }
    return colors[color as keyof typeof colors] || colors.blue
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-yellow-600" />
          <span className="text-sm font-semibold text-gray-700">Smart Replies</span>
        </div>
        <button
          onClick={() => setShowAll(!showAll)}
          className="text-xs text-blue-600 hover:underline"
        >
          {showAll ? 'Show Less' : 'Show All'}
        </button>
      </div>

      {!showAll ? (
        // Suggested replies based on context
        <div className="flex flex-wrap gap-2">
          {suggestedReplies.map((reply) => (
            <button
              key={reply.id}
              onClick={() => onSelectReply(reply.text)}
              className={`px-3 py-2 border rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${getColorClasses(
                reply.color
              )}`}
            >
              {reply.icon}
              {reply.text}
            </button>
          ))}
        </div>
      ) : (
        // All replies with category filter
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setCategory('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                category === 'ALL' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              All
            </button>
            {['GREETING', 'ACKNOWLEDGMENT', 'SCHEDULING', 'POSITIVE', 'NEGATIVE', 'QUESTION', 'CLOSING'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                  category === cat ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {cat.charAt(0) + cat.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {filteredReplies.map((reply) => (
              <button
                key={reply.id}
                onClick={() => {
                  onSelectReply(reply.text)
                  setShowAll(false)
                }}
                className={`px-3 py-2 border rounded-lg text-sm font-medium transition-colors text-left flex items-start gap-2 ${getColorClasses(
                  reply.color
                )}`}
              >
                <span className="mt-0.5">{reply.icon}</span>
                <span>{reply.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-gray-500 italic">
        💡 Tip: Click any reply to insert it into your message. Suggestions adapt to the conversation context.
      </p>
    </div>
  )
}
