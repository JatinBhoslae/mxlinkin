'use client'

import { useEffect, useState } from 'react'
import { Flame } from 'lucide-react'

/**
 * Trending Badge - Shows count of viral trends
 */
export function TrendingBadge() {
  const [viralCount, setViralCount] = useState(0)

  useEffect(() => {
    // Fetch viral trend count
    const fetchViralCount = async () => {
      try {
        const res = await fetch('/api/trending/metrics?timeframe=1H')
        const data = await res.json()
        const viral = data.trends?.filter((t: any) => t.trendStrength === 'VIRAL').length || 0
        setViralCount(viral)
      } catch (error) {
        console.error('Failed to fetch trending count:', error)
      }
    }

    fetchViralCount()
    // Refresh every 5 minutes
    const interval = setInterval(fetchViralCount, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  if (viralCount === 0) return null

  return (
    <div className="relative inline-flex items-center">
      <Flame className="w-5 h-5 text-orange-500" />
      {viralCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center">
          {viralCount}
        </span>
      )}
    </div>
  )
}
