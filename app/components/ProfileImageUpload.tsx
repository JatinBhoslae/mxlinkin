'use client'

import { useState, useRef } from 'react'
import { useSession } from 'next-auth/react'
import Image from 'next/image'
import { useProfileImages } from '@/contexts/ProfileImagesContext'

interface ProfileImageUploadProps {
  currentImage?: string | null
  onUploadSuccess?: (imageUrl: string) => void
  disabled?: boolean
}

export function ProfileImageUpload({
  currentImage,
  onUploadSuccess,
  disabled = false
}: ProfileImageUploadProps) {
  const { data: session, update: updateSession } = useSession()
  const { syncProfileImages } = useProfileImages()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB')
      return
    }

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)

    // Upload file
    await uploadImage(file)
  }

  const uploadImage = async (file: File) => {
    setLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload/profile-image', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Upload failed')
      }

      const data = await response.json()
      setPreview(null)
      // Globally sync the new photo across the whole app (all tabs)
      if (session?.user?.id) {
        syncProfileImages({
          userId: session.user.id,
          photoUrl: data.imageUrl,
          bannerUrl: undefined,
        })
      }
      onUploadSuccess?.(data.imageUrl)
      try {
        await updateSession()
      } catch (sessionError) {
        console.error('Profile image was uploaded, but the session refresh failed:', sessionError)
        setError('Photo uploaded, but your session could not be refreshed.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
      setPreview(null)
    } finally {
      setLoading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const displayImage = preview || currentImage || null

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Image Preview */}
      <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-blue-400 to-blue-700 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
        {displayImage ? (
          <Image
            src={displayImage}
            alt="Profile"
            fill
            className="object-cover"
            priority
          />
        ) : (
          <span className="text-white text-4xl font-bold">
            {(session?.user?.name || 'U').charAt(0).toUpperCase()}
          </span>
        )}
        {preview && (
          <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
            <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        )}
      </div>

      {/* Upload Button */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          disabled={loading || disabled}
          className="hidden"
          aria-label="Upload profile image"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={loading || disabled}
          className="px-6 py-2 bg-blue-700 text-white font-semibold rounded-full hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Uploading...' : 'Change photo'}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}
      {/* Success Message */}
      {!error && preview && !loading && (
        <div className="text-green-600 text-sm bg-green-50 px-3 py-2 rounded-lg">
          ✓ Image updated successfully
        </div>
      )}
      {/* Info */}
      <p className="text-xs text-gray-600 text-center">
        JPG, PNG, GIF up to 5MB
      </p>
    </div>
  )
}
