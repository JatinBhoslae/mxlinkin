'use client'
/* eslint-disable @next/next/no-img-element */

import { Star, Users, Clock } from 'lucide-react'
import Link from 'next/link'

interface CourseCardProps {
  id: string
  title: string
  instructor: {
    name: string
    image?: string
  }
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'
  duration?: number
  rating?: number
  enrolledCount?: number
  thumbnail?: string
  price?: number
}

export function CourseCard({
  id,
  title,
  instructor,
  level,
  duration,
  rating = 4.5,
  enrolledCount = 0,
  thumbnail,
  price,
}: CourseCardProps) {
  const levelColors = {
    BEGINNER: 'bg-green-100 text-green-800',
    INTERMEDIATE: 'bg-blue-100 text-blue-800',
    ADVANCED: 'bg-purple-100 text-purple-800',
    EXPERT: 'bg-red-100 text-red-800',
  }

  return (
    <Link href={`/learning/${id}`}>
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition cursor-pointer h-full flex flex-col">
        {/* Thumbnail */}
        <div className="w-full h-40 bg-gradient-to-br from-blue-400 to-blue-600">
          {thumbnail && (
            <img src={thumbnail} alt={title} className="w-full h-full object-cover" />
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between mb-2">
            <span className={`text-xs font-medium px-2 py-1 rounded ${levelColors[level]}`}>
              {level}
            </span>
          </div>

          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{title}</h3>

          {/* Instructor */}
          <div className="flex items-center space-x-2 mb-4">
            <div className="w-6 h-6 rounded-full bg-gray-300 flex-shrink-0">
              {instructor.image && (
                <img src={instructor.image} alt={instructor.name} className="w-full h-full rounded-full object-cover" />
              )}
            </div>
            <span className="text-sm text-gray-600">{instructor.name}</span>
          </div>

          {/* Stats */}
          <div className="flex items-center space-x-4 text-xs text-gray-600 mt-auto pt-4 border-t border-gray-100">
            <div className="flex items-center space-x-1">
              <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
              <span>{rating}</span>
            </div>
            {duration && (
              <div className="flex items-center space-x-1">
                <Clock className="h-4 w-4" />
                <span>{Math.ceil(duration / 60)}h</span>
              </div>
            )}
            <div className="flex items-center space-x-1">
              <Users className="h-4 w-4" />
              <span>{enrolledCount}</span>
            </div>
          </div>

          {/* Price/Enroll */}
          <button className="w-full bg-blue-600 text-white px-4 py-2 rounded mt-4 font-medium hover:bg-blue-700 transition text-sm">
            {price ? `$${price}` : 'Enroll Free'}
          </button>
        </div>
      </div>
    </Link>
  )
}
