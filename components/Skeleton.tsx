'use client'

import React from 'react'

interface SkeletonProps {
  count?: number
  height?: string
  width?: string
  circle?: boolean
  className?: string
}

export function Skeleton({
  count = 1,
  height = '1rem',
  width = '100%',
  circle = false,
  className = ''
}: SkeletonProps) {
  const baseClass = 'bg-gray-200 animate-pulse'
  const circleClass = circle ? 'rounded-full' : 'rounded'
  const customClass = `${baseClass} ${circleClass} ${className}`

  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={customClass}
          style={{ height, width }}
          aria-hidden="true"
        />
      ))}
    </>
  )
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-4">
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton count={3} height="0.875rem" width="100%" className="mb-2" />
      <Skeleton height="2.5rem" width="40%" />
    </div>
  )
}

export function SkeletonDiscussionCard() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <Skeleton height="2.5rem" width="2.5rem" circle />
        <div className="flex-1">
          <Skeleton height="1rem" width="40%" className="mb-2" />
          <Skeleton height="0.75rem" width="60%" />
        </div>
      </div>
      <Skeleton count={2} height="0.875rem" width="100%" className="mb-2" />
      <div className="flex gap-4">
        <Skeleton height="1rem" width="60px" />
        <Skeleton height="1rem" width="60px" />
      </div>
    </div>
  )
}

export function SkeletonPeerReviewCard() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
      <div>
        <Skeleton height="1.25rem" width="70%" className="mb-2" />
        <Skeleton height="0.875rem" width="50%" />
      </div>
      <div className="space-y-2">
        <Skeleton height="1rem" width="100%" />
        <Skeleton height="1rem" width="90%" />
        <Skeleton height="1rem" width="95%" />
      </div>
      <div className="flex gap-2">
        <Skeleton height="2rem" width="80px" />
        <Skeleton height="2rem" width="80px" />
      </div>
    </div>
  )
}
