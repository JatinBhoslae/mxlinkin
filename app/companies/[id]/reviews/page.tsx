'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Star, ThumbsUp, TrendingUp, DollarSign, Filter, Building2, Users, Award, MapPin, Calendar } from 'lucide-react'

interface Review {
  id: string,
  rating: number,
  title: string,
  pros: string,
  cons: string,
  advice: string,
  position: string,
  location: string,
  employmentStatus: 'current' | 'former',
  yearsAtCompany: string,
  date: string,
  helpful: number,
  isVerified: boolean
}

interface CompanyRatings {
  overall: number,
  culture: number,
  workLifeBalance: number,
  compensation: number,
  management: number,
  careerGrowth: number,
  totalReviews: number
}

export default function CompanyReviewsPage() {
  const params = useParams()
  const router = useRouter()
  const companyId = params?.id as string

  const [company, setCompany] = useState<any>(null)
  const [ratings, setRatings] = useState<CompanyRatings | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'current' | 'former'>('all')
  const [sortBy, setSortBy] = useState<'recent' | 'helpful' | 'rating'>('recent')

  useEffect(() => {
    const fetchData = async () => {
      await new Promise(resolve => setTimeout(resolve, 900))
      
      // Mock company data
      setCompany({
        id: companyId,
        name: 'Google',
        logo: 'https://logo.clearbit.com/google.com',
        industry: 'Technology',
        size: '10,000+ employees',
        headquarters: 'Mountain View, CA'
      })

      // Mock ratings
      setRatings({
        overall: 4.5,
        culture: 4.7,
        workLifeBalance: 4.3,
        compensation: 4.6,
        management: 4.2,
        careerGrowth: 4.5,
        totalReviews: 1247
      })

      // Mock reviews
      setReviews([
        {
          id: '1',
          rating: 5,
          title: 'Amazing place to work with great culture',
          pros: 'Excellent work-life balance, competitive compensation, amazing perks and benefits, smart colleagues, cutting-edge technology, opportunities to work on impactful projects.',
          cons: 'Can be competitive internally, promotion process can be slow, some teams have more bureaucracy than others.',
          advice: 'Focus on building relationships and making your work visible. Take advantage of all the learning opportunities.',
          position: 'Senior Software Engineer',
          location: 'Mountain View, CA',
          employmentStatus: 'current',
          yearsAtCompany: '3 years',
          date: '2 weeks ago',
          helpful: 87,
          isVerified: true
        }, {
          id: '2',
          rating: 4,
          title: 'Great company but very competitive',
          pros: 'Top-tier compensation and benefits, smart people, good learning opportunities, flexible work arrangements, great cafeteria food.',
          cons: 'High pressure environment, can be difficult to get promoted, some teams are better than others, work-life balance varies by team.',
          advice: 'Do your research on the team before accepting an offer. Team fit is everything at Google.',
          position: 'Product Manager',
          location: 'San Francisco, CA',
          employmentStatus: 'former',
          yearsAtCompany: '2 years',
          date: '1 month ago',
          helpful: 56,
          isVerified: true
        }, {
          id: '3',
          rating: 5,
          title: 'Best decision of my career',
          pros: 'Incredible learning opportunities, work on products used by billions, supportive management, excellent benefits including parental leave, gym memberships, and free meals.',
          cons: 'Can feel like a small fish in a big pond, navigating internal systems can be challenging at first.',
          advice: 'Be proactive in seeking mentorship and don\'t be afraid to switch teams if the fit isn\'t right.',
          position: 'UX Designer',
          location: 'New York, NY',
          employmentStatus: 'current',
          yearsAtCompany: '1 year',
          date: '3 days ago',
          helpful: 34,
          isVerified: true
        }, {
          id: '4',
          rating: 3,
          title: 'Mixed experience - depends on your team',
          pros: 'Good compensation, name recognition on resume, access to cutting-edge technology, smart colleagues.',
          cons: 'Promotion criteria unclear, some managers are better than others, can feel like just a number, bureaucracy slows things down.',
          advice: 'Choose your team carefully and set clear expectations with your manager from day one.',
          position: 'Data Scientist',
          location: 'Seattle, WA',
          employmentStatus: 'former',
          yearsAtCompany: '1.5 years',
          date: '2 months ago',
          helpful: 42,
          isVerified: true
        }, {
          id: '5',
          rating: 5,
          title: 'Fantastic internship experience',
          pros: 'Amazing mentorship, real work on production systems, generous intern benefits, great networking opportunities, high conversion rate to full-time.',
          cons: 'As an intern, limited influence on project direction, can be overwhelming at first.',
          advice: 'Take advantage of all the intern events and networking opportunities. Build relationships that last beyond the internship.',
          position: 'Software Engineering Intern',
          location: 'Mountain View, CA',
          employmentStatus: 'former',
          yearsAtCompany: '3 months',
          date: '1 week ago',
          helpful: 28,
          isVerified: true
        }
      ])

      setLoading(false)
    }

    fetchData()
  }, [companyId])

  const filteredReviews = reviews.filter(review => {
    if (filter === 'all') return true
    return review.employmentStatus === filter
  })

  const sortedReviews = [...filteredReviews].sort((a, b) => {
    if (sortBy === 'rating') return b.rating - a.rating
    if (sortBy === 'helpful') return b.helpful - a.helpful
    return 0 // recent is default order
  })

  const renderStars = (rating: number, size: 'sm' | 'md' | 'lg' = 'md') => {
    const sizeClass = size === 'sm' ? 'w-3 h-3' : size === 'md' ? 'w-4 h-4' : 'w-5 h-5'
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            className={`${sizeClass} ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    )
  }

  const RatingBar = ({ label, value }: { label: string; value: number }) => (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-700 w-32">{label}</span>
      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-700 rounded-full"
          style={{ width: `${(value / 5) * 100}%` }}
        />
      </div>
      <span className="text-sm font-semibold text-gray-900 w-8">{value.toFixed(1)}</span>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
              <div className="h-48 bg-gray-300 rounded"></div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => router.push(`/companies/${companyId}`)}
              className="text-blue-700 hover:underline mb-4 flex items-center gap-2"
            >
              ← Back to {company?.name}
            </button>
            <div className="flex items-center gap-4 mb-2">
              {company?.logo && (
                <img
                  src={company.logo}
                  alt={company.name}
                  className="w-16 h-16 rounded-lg border border-gray-200"
                />
              )}
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  {company?.name} Reviews
                </h1>
                <p className="text-gray-600">
                  {company?.industry} • {company?.size}
                </p>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Overall Ratings Card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-6">
                <h2 className="font-bold text-gray-900 mb-6 text-xl">Overall Rating</h2>
                
                <div className="text-center mb-6 pb-6 border-b border-gray-200">
                  <div className="text-6xl font-bold text-gray-900 mb-2">
                    {ratings?.overall.toFixed(1)}
                  </div>
                  {renderStars(ratings?.overall || 0, 'lg')}
                  <p className="text-sm text-gray-600 mt-2">
                    Based on {ratings?.totalReviews.toLocaleString()} reviews
                  </p>
                </div>

                <div className="space-y-4">
                  <RatingBar label="Culture & Values" value={ratings?.culture || 0} />
                  <RatingBar label="Work-Life Balance" value={ratings?.workLifeBalance || 0} />
                  <RatingBar label="Compensation" value={ratings?.compensation || 0} />
                  <RatingBar label="Management" value={ratings?.management || 0} />
                  <RatingBar label="Career Growth" value={ratings?.careerGrowth || 0} />
                </div>

                <button
                  onClick={() => router.push(`/companies/${companyId}/culture`)}
                  className="w-full mt-6 px-4 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition"
                >
                  View Culture Insights
                </button>
              </div>
            </div>

            {/* Reviews List */}
            <div className="lg:col-span-2">
              {/* Filters */}
              <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter('all')}
                      className={`px-4 py-2 rounded-full font-semibold transition ${
                        filter === 'all'
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-gray-200 text-gray-900'
                      }`}
                    >
                      All Reviews
                    </button>
                    <button
                      onClick={() => setFilter('current')}
                      className={`px-4 py-2 rounded-full font-semibold transition ${
                        filter === 'current'
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-gray-200 text-gray-900'
                      }`}
                    >
                      Current Employees
                    </button>
                    <button
                      onClick={() => setFilter('former')}
                      className={`px-4 py-2 rounded-full font-semibold transition ${
                        filter === 'former'
                          ? 'bg-blue-700 text-white'
                          : 'bg-white border border-gray-200 text-gray-900'
                      }`}
                    >
                      Former Employees
                    </button>
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  >
                    <option value="recent">Most Recent</option>
                    <option value="helpful">Most Helpful</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>
              </div>

              {/* Reviews */}
              <div className="space-y-4">
                {sortedReviews.map(review => (
                  <div
                    key={review.id}
                    className="bg-white rounded-lg border border-gray-200 p-6"
                  >
                    {/* Review Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {renderStars(review.rating)}
                          {review.isVerified && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full flex items-center gap-1">
                              <Award className="w-3 h-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">
                          {review.title}
                        </h3>
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <span className="font-semibold">{review.position}</span>
                          <span>•</span>
                          <span className={`${
                            review.employmentStatus === 'current'
                              ? 'text-green-600'
                              : 'text-gray-600'
                          }`}>
                            {review.employmentStatus === 'current' ? 'Current Employee' : 'Former Employee'}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {review.location}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {review.yearsAtCompany} • {review.date}
                        </p>
                      </div>
                    </div>

                    {/* Review Content */}
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <ThumbsUp className="w-4 h-4 text-green-600" />
                          Pros
                        </h4>
                        <p className="text-gray-700">{review.pros}</p>
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-orange-600" />
                          Cons
                        </h4>
                        <p className="text-gray-700">{review.cons}</p>
                      </div>

                      {review.advice && (
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-blue-600" />
                            Advice to Management
                          </h4>
                          <p className="text-gray-700">{review.advice}</p>
                        </div>
                      )}
                    </div>

                    {/* Review Footer */}
                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
                      <button className="text-sm text-gray-600 hover:text-blue-700 flex items-center gap-2">
                        <ThumbsUp className="w-4 h-4" />
                        Helpful ({review.helpful})
                      </button>
                      <button className="text-sm text-gray-600 hover:text-blue-700">
                        Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
