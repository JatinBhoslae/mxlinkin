'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  BookOpen,
  Search,
  Filter,
  Star,
  Clock,
  Users,
  Award,
  TrendingUp,
  Play,
  Bookmark,
  SlidersHorizontal,
  MoreHorizontal,
} from 'lucide-react'

interface Course {
  id: string
  title: string
  instructor: string
  category: string
  duration: string
  level: string
  students: number
  rating: number
  reviews: number
  image: string
  description: string
  tags: string[]
  isSaved: boolean
}

export function LearningCoursesClient() {
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([
    {
      id: '1',
      title: 'Product Management Fundamentals',
      instructor: 'Sarah Thompson',
      category: 'Product Management',
      duration: '8 weeks',
      level: 'Beginner',
      students: 12400,
      rating: 4.8,
      reviews: 892,
      image:
        'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
      description: 'Learn the fundamentals of product management from industry experts',
      tags: ['Product', 'Strategy', 'Business'],
      isSaved: false,
    },
    {
      id: '2',
      title: 'Data Analysis & SQL',
      instructor: 'Michael Chen',
      category: 'Technical',
      duration: '6 weeks',
      level: 'Intermediate',
      students: 8900,
      rating: 4.9,
      reviews: 756,
      image:
        'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=300&fit=crop',
      description: 'Master data analysis and SQL for business intelligence',
      tags: ['Data', 'SQL', 'Analytics'],
      isSaved: true,
    },
    {
      id: '3',
      title: 'Leadership & Management',
      instructor: 'Emily Rodriguez',
      category: 'Leadership',
      duration: '10 weeks',
      level: 'Advanced',
      students: 6200,
      rating: 4.7,
      reviews: 521,
      image:
        'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
      description: 'Develop leadership skills and manage high-performing teams',
      tags: ['Leadership', 'Management', 'Team'],
      isSaved: false,
    },
    {
      id: '4',
      title: 'Strategic Communication',
      instructor: 'David Park',
      category: 'Communication',
      duration: '4 weeks',
      level: 'Intermediate',
      students: 9800,
      rating: 4.6,
      reviews: 634,
      image:
        'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
      description: 'Master the art of strategic communication in business',
      tags: ['Communication', 'Presentation', 'Strategy'],
      isSaved: false,
    },
  ])

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState('rating')
  const [showFilters, setShowFilters] = useState(false)

  const categories = ['all', 'Product Management', 'Technical', 'Leadership', 'Communication', 'Marketing']

  const filteredCourses = courses
    .filter(
      (c) =>
        (selectedCategory === 'all' || c.category === selectedCategory) &&
        (c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.instructor.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating
      if (sortBy === 'popular') return b.students - a.students
      return 0
    })

  const handleSaveCourse = (id: string) => {
    setCourses(
      courses.map((c) => (c.id === id ? { ...c, isSaved: !c.isSaved } : c))
    )
  }

  return (
    <main className="flex-1 md:ml-0">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Learning & Courses</h1>
          <p className="text-gray-600 mt-2">Advance your skills with professional courses</p>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search courses or instructors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition flex items-center gap-2"
          >
            <SlidersHorizontal size={18} />
            Filter
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex overflow-x-auto gap-2 mb-6 pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>

        {/* Sort Option */}
        <div className="mb-6 flex gap-3">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
          >
            <option value="rating">Highest Rated</option>
            <option value="popular">Most Popular</option>
            <option value="new">Newest</option>
          </select>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition flex flex-col"
              >
                {/* Image */}
                <div className="relative h-40 bg-[#dce6f1] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={course.image}
                    alt={course.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const img = e.currentTarget
                      if (img.dataset.fallbackApplied === '1') return
                      img.dataset.fallbackApplied = '1'
                      img.src = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(course.title)}&backgroundColor=0a66c2,004182,70b5f9`
                    }}
                  />
                  <button
                    onClick={() => handleSaveCourse(course.id)}
                    className={`absolute top-2 right-2 p-2 rounded-full transition ${
                      course.isSaved
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/80 text-gray-800 hover:bg-white'
                    }`}
                  >
                    <Bookmark
                      size={18}
                      fill={course.isSaved ? 'currentColor' : 'none'}
                    />
                  </button>
                  <div className="absolute bottom-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs font-medium flex items-center gap-1">
                    <Clock size={12} />
                    {course.duration}
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                      {course.level}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                      {course.category}
                    </span>
                  </div>

                  <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                    {course.title}
                  </h3>

                  <p className="text-sm text-gray-600 mb-3">
                    by {course.instructor}
                  </p>

                  {/* Rating */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={
                            i < Math.floor(course.rating)
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-300'
                          }
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-600">
                      {course.rating} ({course.reviews})
                    </span>
                  </div>

                  {/* Students */}
                  <div className="flex items-center gap-2 text-xs text-gray-600 mb-4">
                    <Users size={14} />
                    {(course.students / 1000).toFixed(1)}K students
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {course.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => router.push(`/learning/${course.id}`)}
                    className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium flex items-center justify-center gap-2 mt-auto"
                  >
                    <Play size={16} />
                    Start Learning
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-600">No courses found</p>
          </div>
        )}
      </div>
    </main>
  )
}
