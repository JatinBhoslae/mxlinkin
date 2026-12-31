'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

/**
 * Global profile image synchronization.
 *
 * When a user changes their profile picture or cover banner, this provider:
 *  1. Maps the userId -> latest imageUrl immediately (so every <img> re-renders).
 *  2. Adds a cache-busting version to each URL (defeats HTTP/SW caches).
 *  3. Broadcasts the change to every other open tab via BroadcastChannel
 *     (no page refresh or re-login required anywhere).
 *  4. Notifies data hooks (feed, messaging, network, notifications, search)
 *     so lists that embed stale avatar URLs re-fetch.
 */

export interface ProfileImageUpdate {
  userId: string
  photoUrl?: string | null
  bannerUrl?: string | null
  /** bumped version used for cache-busting */
  version: number
}

interface ProfileImagesContextValue {
  /** Returns the latest known URL for a user's profile photo (cache-busted). */
  getPhotoUrl: (userId: string, fallbackUrl?: string | null) => string | null
  /** Returns the latest known URL for a user's cover banner (cache-busted). */
  getBannerUrl: (userId: string, fallbackUrl?: string | null) => string | null
  /** Push a fresh image (called by upload/PUT endpoints' clients). */
  syncProfileImages: (update: Omit<ProfileImageUpdate, 'version'> & { version?: number }) => void
  /** Subscribe to sync events (used by data hooks to re-fetch lists). */
  onProfileImagesUpdated: (listener: (update: ProfileImageUpdate) => void) => () => void
}

const ProfileImagesContext = createContext<ProfileImagesContextValue | null>(null)

const STORAGE_KEY = 'mxlinkin:profile-images'

type ImageMap = Record<string, { photoUrl?: string | null; bannerUrl?: string | null; version: number }>

function readStored(): ImageMap {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as ImageMap
  } catch {
    return {}
  }
}

export function ProfileImagesProvider({ children }: { children: React.ReactNode }) {
  // Lazily initialized from localStorage on the client so the very first
  // render already carries any images synced earlier (SSR returns {}).
  const [images, setImages] = useState<ImageMap>(() =>
    typeof window === 'undefined' ? {} : readStored()
  )
  const listenersRef = useRef(new Set<(update: ProfileImageUpdate) => void>())
  const channelRef = useRef<BroadcastChannel | null>(null)

  useEffect(() => {
    // Sync across tabs
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('mxlinkin-profile-images')
      channelRef.current = channel
      channel.onmessage = (event) => {
        const update = event.data as ProfileImageUpdate
        if (!update?.userId) return
        setImages((prev) => ({
          ...prev,
          [update.userId]: {
            photoUrl: update.photoUrl,
            bannerUrl: update.bannerUrl,
            version: update.version,
          },
        }))
        listenersRef.current.forEach((listener) => listener(update))
      }
      return () => {
        channel.close()
        channelRef.current = null
      }
    }
  }, [])

  const applyUpdate = useCallback((update: ProfileImageUpdate, broadcast: boolean) => {
    if (!update.userId) return
    setImages((prev) => ({
      ...prev,
      [update.userId]: {
        photoUrl: update.photoUrl,
        bannerUrl: update.bannerUrl,
        version: update.version,
      },
    }))
    try {
      const stored = readStored()
      stored[update.userId] = {
        photoUrl: update.photoUrl,
        bannerUrl: update.bannerUrl,
        version: update.version,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    } catch {
      // storage full/unavailable — in-memory sync still works for this tab
    }
    if (broadcast && channelRef.current) {
      channelRef.current.postMessage(update)
    }
    listenersRef.current.forEach((listener) => listener(update))
  }, [])

  const syncProfileImages = useCallback(
    (update: Omit<ProfileImageUpdate, 'version'> & { version?: number }) => {
      applyUpdate({ ...update, version: update.version ?? Date.now() }, true)
    },
    [applyUpdate]
  )

  const withVersion = useCallback((url: string | null | undefined, version: number) => {
    if (!url) return null
    if (!version) return url
    try {
      const parsed = new URL(url, window.location.origin)
      parsed.searchParams.set('v', String(version))
      if (parsed.origin === window.location.origin) {
        return `${parsed.pathname}${parsed.search}`
      }
      return parsed.toString()
    } catch {
      const sep = url.includes('?') ? '&' : '?'
      return `${url}${sep}v=${version}`
    }
  }, [])

  const getPhotoUrl = useCallback(
    (userId: string, fallbackUrl?: string | null) => {
      const entry = userId ? images[userId] : undefined
      const url = entry?.photoUrl ?? fallbackUrl ?? null
      return url ? withVersion(url, entry?.version ?? 0) : null
    },
    [images, withVersion]
  )

  const getBannerUrl = useCallback(
    (userId: string, fallbackUrl?: string | null) => {
      const entry = userId ? images[userId] : undefined
      const url = entry?.bannerUrl ?? fallbackUrl ?? null
      return url ? withVersion(url, entry?.version ?? 0) : null
    },
    [images, withVersion]
  )

  const onProfileImagesUpdated = useCallback(
    (listener: (update: ProfileImageUpdate) => void) => {
      listenersRef.current.add(listener)
      return () => {
        listenersRef.current.delete(listener)
      }
    },
    []
  )

  const value = useMemo(
    () => ({ getPhotoUrl, getBannerUrl, syncProfileImages, onProfileImagesUpdated }),
    [getPhotoUrl, getBannerUrl, syncProfileImages, onProfileImagesUpdated]
  )

  return <ProfileImagesContext.Provider value={value}>{children}</ProfileImagesContext.Provider>
}

export function useProfileImages(): ProfileImagesContextValue {
  const context = useContext(ProfileImagesContext)
  if (!context) {
    throw new Error('useProfileImages must be used within ProfileImagesProvider')
  }
  return context
}
