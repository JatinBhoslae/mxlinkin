'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShoppingCart,
  Search,
  SlidersHorizontal,
  Star,
  Heart
} from 'lucide-react'

interface Service {
  id: string,
  title: string,
  provider: string,
  category: string,
  price: string,
  rating: number,
  reviews: number,
  image: string,
  description: string,
  tags: string[],
  savedCount: number,
  isSaved: boolean
}

export function ServicesClient() {
  const router = useRouter()
  const [services, setServices] = useState<Service[]>([
    {
      id: '1',
      title: 'Resume Writing & Optimization',
      provider: 'Career Boost Pro',
      category: 'Career Services',
      price: '$150-300',
      rating: 4.8,
      reviews: 342,
      image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=300&fit=crop',
      description: 'Professional resume writing tailored to tech industry. ATS optimized.',
      tags: ['Resume', 'Career', 'Writing'],
      savedCount: 1240,
      isSaved: false
    }, {
      id: '2',
      title: 'MXLinkin Photo Session',
      provider: 'Professional Headshots Co',
      category: 'Professional Photos',
      price: '$200-400',
      rating: 4.9,
      reviews: 567,
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop',
      description: 'Professional headshot photography for MXLinkin profiles.',
      tags: ['Headshot', 'Photography', 'Branding'],
      savedCount: 2100,
      isSaved: true
    }, {
      id: '3',
      title: 'Interview Coaching',
      provider: 'Interview Masters',
      category: 'Interview Prep',
      price: '$75-150/hr',
      rating: 4.7,
      reviews: 289,
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
      description: '1-on-1 mock interviews with tech industry experts.',
      tags: ['Interview', 'Coaching', 'Tech'],
      savedCount: 890,
      isSaved: false
    }, {
      id: '4',
      title: 'Career Transition Consulting',
      provider: 'NextStep Career',
      category: 'Career Consulting',
      price: '$200-500/hr',
      rating: 4.6,
      reviews: 156,
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
      description: 'Strategic guidance for career changes and transitions.',
      tags: ['Consulting', 'Strategy', 'Career'],
      savedCount: 450,
      isSaved: false
    }, {
      id: '5',
      title: 'MXLinkin Profile Optimization',
      provider: 'Profile Pro',
      category: 'Profile Services',
      price: '$100-200',
      rating: 4.8,
      reviews: 421,
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=300&fit=crop',
      description: 'Complete MXLinkin profile redesign and optimization.',
      tags: ['Profile', 'Optimization', 'MXLinkin'],
      savedCount: 1650,
      isSaved: false
    }
  ])

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState('rating')
  const [showFilters, setShowFilters] = useState(false)

  const categories = ['all', 'Career Services', 'Professional Photos', 'Interview Prep', 'Career Consulting', 'Profile Services']

  const filteredServices = services
    .filter(s => (selectedCategory === 'all' || s.category === selectedCategory) &&
      (s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
       s.provider.toLowerCase().includes(searchQuery.toLowerCase())))
    .sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating
      if (sortBy === 'popular') return b.savedCount - a.savedCount
      return 0
    })

  const handleSaveService = (id: string) => {
    setServices(services.map(s =>
      s.id === id ? { ...s, isSaved: !s.isSaved } : s
    ))
  }

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Services Marketplace</h1>
        <p className="text-gray-600 mt-2">Discover professional services to advance your career</p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search services or providers..."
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
        {categories.map(cat => (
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

      {/* Services Grid */}
      {filteredServices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map(service => (
            <div
              key={service.id}
              className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition"
            >
              {/* Image */}
              <div className="relative h-40 bg-gray-200 overflow-hidden">
                <img
                  src={service.image}
                  alt={service.title}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => handleSaveService(service.id)}
                  className={`absolute top-2 right-2 p-2 rounded-full transition ${
                    service.isSaved
                      ? 'bg-red-500 text-white'
                      : 'bg-white/80 text-gray-800 hover:bg-white'
                  }`}
                >
                  <Heart size={18} fill={service.isSaved ? 'currentColor' : 'none'} />
                </button>
              </div>

              {/* Content */}
              <div className="p-4">
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                  {service.category}
                </span>

                <h3 className="font-semibold text-gray-900 mt-2 line-clamp-2">
                  {service.title}
                </h3>

                <p className="text-sm text-gray-600 mt-1">
                  by {service.provider}
                </p>

                {/* Rating */}
                <div className="flex items-center gap-2 mt-3 mb-3">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        className={i < Math.floor(service.rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-600">
                    {service.rating} ({service.reviews} reviews)
                  </span>
                </div>

                {/* Price */}
                <p className="text-lg font-bold text-gray-900 mb-3">
                  {service.price}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {service.tags.slice(0, 2).map(tag => (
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
                  onClick={() => router.push('/services')}
                  className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <ShoppingCart size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-600">No services found</p>
        </div>
      )}
    </>
  )
}
