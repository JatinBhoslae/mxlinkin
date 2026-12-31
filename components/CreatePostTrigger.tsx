'use client'

import { useState } from 'react'
import Image from 'next/image'
import {
  Image as ImageIcon,
  Video,
  Calendar,
  Sparkles,
  PenSquare,
} from 'lucide-react'
import { CreatePostModal } from './CreatePostModal'

interface CreatePostTriggerProps {
  userImage?: string | null
  userName?: string | null
  companyId?: string
  onPostCreated?: (post: Record<string, unknown>) => void
}

export function CreatePostTrigger({ userImage, userName, companyId, onPostCreated }: CreatePostTriggerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)

  const openModal = () => setIsModalOpen(true)

  const actions = [
    { icon: Video, label: 'Video', color: 'text-[#56687d]' },
    { icon: ImageIcon, label: 'Media', color: 'text-[#378fe9]' },
    { icon: PenSquare, label: 'Write article', color: 'text-[#e06847]' },
  ]

  return (
    <>
      <div className="rounded-lg border border-[#dedede] bg-white shadow-sm">
        {/* Top: Avatar + input pill */}
        <div className="flex items-center gap-2 px-3 pt-3 pb-2">
          <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-full">
            {userImage ? (
              <Image
                src={userImage}
                unoptimized
                alt={userName || 'User'}
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#70b5f9] to-[#0a66c2] text-lg font-bold text-white">
                {(userName?.charAt(0) || 'U').toUpperCase()}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={openModal}
            className="flex-1 rounded-full border border-[#a8a8a8] bg-white px-4 py-[10px] text-left text-sm font-semibold text-[#666666] transition hover:bg-[#f3f2ef] active:scale-[0.99]"
          >
            Start a post
          </button>
        </div>

        {/* Bottom row: action buttons */}
        <div className="flex items-center justify-between border-t border-[#f0f0f0] px-2 py-1.5">
          {actions.map(({ icon: Icon, label, color }) => (
            <button
              key={label}
              type="button"
              onClick={openModal}
              className="flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-2 text-xs font-medium text-[#56687d] transition hover:bg-[#f3f2ef] sm:text-sm"
            >
              <Icon className={`h-[18px] w-[18px] ${color}`} aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <CreatePostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userImage={userImage}
        userName={userName}
        companyId={companyId}
        onPostCreated={onPostCreated}
      />
    </>
  )
}
