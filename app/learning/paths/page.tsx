'use client'

import { LearningPathsUI } from '@/components/LearningPathsUI'

export default function LearningPathsPage() {
  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Learning Paths</h1>
          <p className="text-gray-600">
            Follow structured learning journeys to master new skills
          </p>
        </div>

        <LearningPathsUI />
      </div>
    </div>
  )
}
