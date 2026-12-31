'use client'

import { useEffect } from 'react'
import { useProfileImages } from '@/contexts/ProfileImagesContext'

/**
 * useSyncedImage — resolve a user's avatar/cover with global sync applied.
 *
 * Use this in every component that renders a user image (Profile Cards,
 * Feed posts, My Network, Messaging, Comments, Search Results,
 * Notifications, Suggested Connections, etc.):
 *
 *   const photo = useSyncedImage(authorId, post.author.image)
 *   const banner = useSyncedImage(userId, profile.bannerKey, 'banner')
 *
 * The returned URL is always the latest uploaded image, cache-busted,
 * so <img>/<Image> immediately shows the new file without refresh.
 */
export function useSyncedImage(
  userId: string | null | undefined,
  fallbackUrl?: string | null,
  kind: 'photo' | 'banner' = 'photo'
): string | null {
  const { getPhotoUrl, getBannerUrl } = useProfileImages()
  const resolver = kind === 'banner' ? getBannerUrl : getPhotoUrl
  return userId ? resolver(userId, fallbackUrl ?? null) : fallbackUrl ?? null
}

/**
 * Re-run a fetcher whenever a profile image changes globally.
 * Used by data hooks (feed, network, messaging, notifications, search)
 * so list items re-render with fresh avatar URLs.
 */
export function useProfileImageSyncEffect(onChange: () => void) {
  const { onProfileImagesUpdated } = useProfileImages()
  useEffect(() => {
    return onProfileImagesUpdated(onChange)
  }, [onProfileImagesUpdated, onChange])
}
