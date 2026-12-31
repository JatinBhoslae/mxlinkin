'use client'
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react'
import { useRef } from 'react'
import { Image as ImageIcon, Video, Calendar, FileText } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export function PostComposer() {
  const { data: session } = useSession()
  const router = useRouter()
  const [content, setContent] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const openFilePicker = () => {
    fileInputRef.current?.click()
  }

  const handlePost = async () => {
    if (!content.trim()) return
    
    // Call API to create post
    console.log('Posting:', content)
    setContent('')
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
      {/* Header */}
      <div className="flex items-start space-x-4 mb-4">
        <div className="w-12 h-12 rounded-full bg-gray-300 flex-shrink-0">
          {session?.user?.image && (
            <img src={session.user.image} alt="Profile" className="w-full h-full rounded-full object-cover" />
          )}
        </div>
        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind?"
            className="w-full text-gray-900 placeholder-gray-600 focus:outline-none resize-none text-lg"
            rows={3}
          />
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-gray-100 py-3 mb-3" />

      {/* Actions */}
      <div className="flex items-center justify-between">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*,video/*"
          onChange={() => {}}
        />
        <div className="flex items-center space-x-3">
          <button
            onClick={openFilePicker}
            className="flex items-center space-x-2 text-[#0A66C2] hover:text-[#004182] px-3 py-2 rounded hover:bg-[#E8F3FF] transition"
          >
            <ImageIcon className="h-5 w-5" />
            <span className="text-sm hidden sm:inline">Photo</span>
          </button>
          <button
            onClick={openFilePicker}
            className="flex items-center space-x-2 text-[#0A66C2] hover:text-[#004182] px-3 py-2 rounded hover:bg-[#E8F3FF] transition"
          >
            <Video className="h-5 w-5" />
            <span className="text-sm hidden sm:inline">Video</span>
          </button>
          <button
            onClick={() => router.push('/events')}
            className="flex items-center space-x-2 text-[#0A66C2] hover:text-[#004182] px-3 py-2 rounded hover:bg-[#E8F3FF] transition"
          >
            <Calendar className="h-5 w-5" />
            <span className="text-sm hidden sm:inline">Event</span>
          </button>
          <button
            onClick={() => router.push('/articles/create')}
            className="flex items-center space-x-2 text-[#0A66C2] hover:text-[#004182] px-3 py-2 rounded hover:bg-[#E8F3FF] transition"
          >
            <FileText className="h-5 w-5" />
            <span className="text-sm hidden sm:inline">Article</span>
          </button>
        </div>
        <button
          onClick={handlePost}
          disabled={!content.trim()}
          className="bg-[#0A66C2] text-white px-6 py-2 rounded-full font-medium hover:bg-[#004182] disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          Post
        </button>
      </div>
    </div>
  )
}
