'use client'

import React from 'react'
import { MessageSquare, Package, Zap, Users, BookOpen, Award } from 'lucide-react'

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
  }
  variant?: 'default' | 'small' | 'minimal'
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  variant = 'default'
}: EmptyStateProps) {
  const sizeClasses = {
    default: 'min-h-96 py-12',
    small: 'min-h-48 py-8',
    minimal: 'py-6'
  }

  return (
    <div className={`${sizeClasses[variant]} flex flex-col items-center justify-center text-center`}>
      {icon && <div className="mb-4 text-gray-400">{icon}</div>}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 text-sm mb-4 max-w-sm">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}

export function EmptyDiscussions() {
  return (
    <EmptyState
      icon={<MessageSquare className="h-12 w-12" />}
      title="No discussions yet"
      description="Be the first to start a discussion in this course. Ask questions and engage with classmates."
      action={{
        label: 'Start Discussion',
        onClick: () => window.location.hash = '#new-discussion'
      }}
    />
  )
}

export function EmptyPeerReviews() {
  return (
    <EmptyState
      icon={<Award className="h-12 w-12" />}
      title="No assignments yet"
      description="This course doesn't have any assignments requiring peer reviews."
      variant="small"
    />
  )
}

export function EmptyCompanyReviews() {
  return (
    <EmptyState
      icon={<Package className="h-12 w-12" />}
      title="No reviews yet"
      description="Be the first to share your experience working at this company."
      action={{
        label: 'Write Review',
        onClick: () => window.location.hash = '#new-review'
      }}
    />
  )
}

export function EmptyLearningPaths() {
  return (
    <EmptyState
      icon={<BookOpen className="h-12 w-12" />}
      title="No learning paths found"
      description="Check back soon for structured learning journeys tailored to your goals."
      variant="small"
    />
  )
}

export function EmptyConnections() {
  return (
    <EmptyState
      icon={<Users className="h-12 w-12" />}
      title="No connections yet"
      description="Start building your professional network by connecting with colleagues."
      action={{
        label: 'Find Connections',
        onClick: () => window.location.href = '/network'
      }}
    />
  )
}

export function EmptySearchResults({ query }: { query: string }) {
  return (
    <EmptyState
      icon={<Zap className="h-12 w-12" />}
      title="No results found"
      description={`We couldn't find anything matching "${query}". Try different keywords.`}
      variant="small"
    />
  )
}
