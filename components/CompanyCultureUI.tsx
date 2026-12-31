'use client'

import { useState, useEffect } from 'react'
import { Heart, Users, TrendingUp, Lightbulb, Award, Image as ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react'

interface CultureData {
  companyId: string
  mission: string
  values: string[]
  diversityScore: number
  inclusionScore: number
  growthScore: number
  innovationScore: number
  workEnvironment: {
    remote: boolean
    hybrid: boolean
    inOffice: boolean
    flexible: boolean
  }
  benefits: {
    category: string
    items: string[]
  }[]
  testimonials: {
    id: string
    author: string
    position: string
    content: string
    imageUrl?: string
  }[]
  photos: {
    id: string
    url: string
    caption: string
    category: 'OFFICE' | 'TEAM' | 'EVENT' | 'PRODUCT'
  }[]
  teamStructure: {
    department: string
    size: number
    description: string
  }[]
  updatedAt: string
}

export function CompanyCultureUI({ companyId }: { companyId: string }) {
  const [cultureData, setCultureData] = useState<CultureData | null>(null)
  const [loading, setLoading] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [testimonialIndex, setTestimonialIndex] = useState(0)

  // Fetch culture data
  const fetchCultureData = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/companies/${companyId}/culture`)
      if (!response.ok) throw new Error('Failed to fetch culture data')
      
      const data = await response.json()
      setCultureData(data.culture)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCultureData()
  }, [companyId])

  if (loading || !cultureData) {
    return <div className="text-center py-8 text-gray-600">Loading culture information...</div>
  }

  const renderScoreBar = (label: string, score: number, icon: React.ReactNode, color: string) => {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon}
            <span className="text-sm font-semibold text-gray-700">{label}</span>
          </div>
          <span className="text-sm font-bold text-gray-900">{score}/100</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full ${color}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    )
  }

  const nextPhoto = () => {
    setPhotoIndex((prev) => (prev + 1) % cultureData.photos.length)
  }

  const prevPhoto = () => {
    setPhotoIndex((prev) => (prev - 1 + cultureData.photos.length) % cultureData.photos.length)
  }

  const nextTestimonial = () => {
    setTestimonialIndex((prev) => (prev + 1) % cultureData.testimonials.length)
  }

  const prevTestimonial = () => {
    setTestimonialIndex((prev) => (prev - 1 + cultureData.testimonials.length) % cultureData.testimonials.length)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Mission & Values */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Mission & Values</h2>
        <p className="text-gray-800 mb-6 text-lg leading-relaxed">{cultureData.mission}</p>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {cultureData.values.map((value, idx) => (
            <div
              key={idx}
              className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-center"
            >
              <p className="font-semibold text-blue-900">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Culture Scores */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Culture Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {renderScoreBar(
            'Diversity',
            cultureData.diversityScore,
            <Heart className="h-5 w-5 text-pink-600" />,
            'bg-pink-600'
          )}
          {renderScoreBar(
            'Inclusion',
            cultureData.inclusionScore,
            <Users className="h-5 w-5 text-purple-600" />,
            'bg-purple-600'
          )}
          {renderScoreBar(
            'Growth Opportunities',
            cultureData.growthScore,
            <TrendingUp className="h-5 w-5 text-green-600" />,
            'bg-green-600'
          )}
          {renderScoreBar(
            'Innovation',
            cultureData.innovationScore,
            <Lightbulb className="h-5 w-5 text-yellow-600" />,
            'bg-yellow-600'
          )}
        </div>
      </div>

      {/* Work Environment */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Work Environment</h2>
        <div className="flex flex-wrap gap-3">
          {cultureData.workEnvironment.remote && (
            <span className="px-4 py-2 bg-green-100 text-green-800 rounded-full font-semibold">
              Remote Available
            </span>
          )}
          {cultureData.workEnvironment.hybrid && (
            <span className="px-4 py-2 bg-blue-100 text-blue-800 rounded-full font-semibold">
              Hybrid Model
            </span>
          )}
          {cultureData.workEnvironment.inOffice && (
            <span className="px-4 py-2 bg-purple-100 text-purple-800 rounded-full font-semibold">
              In-Office
            </span>
          )}
          {cultureData.workEnvironment.flexible && (
            <span className="px-4 py-2 bg-orange-100 text-orange-800 rounded-full font-semibold">
              Flexible Hours
            </span>
          )}
        </div>
      </div>

      {/* Benefits */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Benefits & Perks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cultureData.benefits.map((benefit, idx) => (
            <div key={idx} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Award className="h-5 w-5 text-blue-600" />
                <h3 className="font-bold text-gray-900">{benefit.category}</h3>
              </div>
              <ul className="space-y-2">
                {benefit.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="text-sm text-gray-700 flex items-start gap-2">
                    <span className="text-blue-600 mt-1">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Photo Gallery */}
      {cultureData.photos.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Life at the Company</h2>
          <div className="relative">
            <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={cultureData.photos[photoIndex].url}
                alt={cultureData.photos[photoIndex].caption}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-center text-sm text-gray-600 mt-3">
              {cultureData.photos[photoIndex].caption}
            </p>

            {cultureData.photos.length > 1 && (
              <>
                <button
                  onClick={prevPhoto}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-lg"
                >
                  <ChevronLeft className="h-6 w-6 text-gray-800" />
                </button>
                <button
                  onClick={nextPhoto}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-lg"
                >
                  <ChevronRight className="h-6 w-6 text-gray-800" />
                </button>
              </>
            )}

            <div className="flex justify-center gap-2 mt-4">
              {cultureData.photos.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setPhotoIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === photoIndex ? 'w-8 bg-blue-600' : 'w-2 bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Employee Testimonials */}
      {cultureData.testimonials.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">What Employees Say</h2>
          <div className="relative">
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-8">
              <div className="flex items-start gap-4 mb-4">
                {cultureData.testimonials[testimonialIndex].imageUrl && (
                  <img
                    src={cultureData.testimonials[testimonialIndex].imageUrl}
                    alt={cultureData.testimonials[testimonialIndex].author}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                )}
                <div>
                  <p className="font-bold text-gray-900">
                    {cultureData.testimonials[testimonialIndex].author}
                  </p>
                  <p className="text-sm text-gray-600">
                    {cultureData.testimonials[testimonialIndex].position}
                  </p>
                </div>
              </div>
              <p className="text-gray-800 text-lg italic leading-relaxed">
                "{cultureData.testimonials[testimonialIndex].content}"
              </p>
            </div>

            {cultureData.testimonials.length > 1 && (
              <>
                <button
                  onClick={prevTestimonial}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white hover:bg-gray-50 rounded-full p-2 shadow-lg"
                >
                  <ChevronLeft className="h-6 w-6 text-gray-800" />
                </button>
                <button
                  onClick={nextTestimonial}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white hover:bg-gray-50 rounded-full p-2 shadow-lg"
                >
                  <ChevronRight className="h-6 w-6 text-gray-800" />
                </button>
              </>
            )}

            <div className="flex justify-center gap-2 mt-4">
              {cultureData.testimonials.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setTestimonialIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === testimonialIndex ? 'w-8 bg-blue-600' : 'w-2 bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Team Structure */}
      {cultureData.teamStructure.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Team Structure</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cultureData.teamStructure.map((team, idx) => (
              <div key={idx} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-gray-900">{team.department}</h3>
                  <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                    {team.size} people
                  </span>
                </div>
                <p className="text-sm text-gray-600">{team.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-center text-xs text-gray-500 py-4">
        Last updated: {new Date(cultureData.updatedAt).toLocaleDateString()}
      </div>
    </div>
  )
}
