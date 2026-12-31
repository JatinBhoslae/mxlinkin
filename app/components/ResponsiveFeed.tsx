'use client'

import { useState, useRef, useEffect } from 'react'

interface ResponsiveFeedProps {
  children: React.ReactNode
}

export function ResponsiveFeed({ children }: ResponsiveFeedProps) {
  const [isLoading, setIsLoading] = useState(false)
  const observerTarget = useRef<HTMLDivElement>(null)

  // Infinite scroll intersection observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          // Load more items
          setIsLoading(true)
          // Simulate loading
          setTimeout(() => setIsLoading(false), 500)
        }
      },
      { threshold: 0.1 }
    )

    if (observerTarget.current) {
      observer.observe(observerTarget.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <div className="w-full">
      <div className="space-y-4">
        {children}
      </div>
      <div ref={observerTarget} className="py-8 flex justify-center">
        {isLoading && (
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></div>
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
          </div>
        )}
      </div>
    </div>
  )
}