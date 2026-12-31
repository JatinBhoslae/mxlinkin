'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, X, Plus, Star, Users, MapPin, DollarSign, TrendingUp, Award, Building2 } from 'lucide-react'

interface Company {
  id: string,
  name: string,
  logo: string,
  industry: string,
  size: string,
  headquarters: string,
  founded: string,
  rating: number,
  totalReviews: number,
  ratings: {
    culture: number,
    workLifeBalance: number,
    compensation: number,
    management: number,
    careerGrowth: number
  },
  salaryRange: {
    min: string,
    max: string,
    median: string
  },
  benefits: string[],
  topPerks: string[],
  openJobs: number,
  employeeGrowth: string
}

const mockCompanies: Company[] = [
  {
    id: '1',
    name: 'Google',
    logo: 'https://logo.clearbit.com/google.com',
    industry: 'Technology',
    size: '100,000+',
    headquarters: 'Mountain View, CA',
    founded: '1998',
    rating: 4.5,
    totalReviews: 12470,
    ratings: {
      culture: 4.7,
      workLifeBalance: 4.3,
      compensation: 4.6,
      management: 4.2,
      careerGrowth: 4.5
    },
    salaryRange: {
      min: '$120K',
      max: '$250K',
      median: '$175K'
    },
    benefits: ['Health Insurance', 'Dental', 'Vision', '401k Match', 'Stock Options', 'Parental Leave'],
    topPerks: ['Free meals', 'On-site gym', 'Shuttle service', 'Pet-friendly'],
    openJobs: 1234,
    employeeGrowth: '+12%'
  }, {
          id: '2',
    name: 'Meta',
    logo: 'https://logo.clearbit.com/meta.com',
    industry: 'Technology',
    size: '75,000+',
    headquarters: 'Menlo Park, CA',
    founded: '2004',
    rating: 4.3,
    totalReviews: 8920,
    ratings: {
      culture: 4.5,
      workLifeBalance: 4.1,
      compensation: 4.7,
      management: 4.0,
      careerGrowth: 4.4
    },
    salaryRange: {
      min: '$125K',
      max: '$260K',
      median: '$180K'
    },
    benefits: ['Health Insurance', 'Dental', 'Vision', '401k Match', 'RSUs', 'Unlimited PTO'],
    topPerks: ['Free meals', 'Gym membership', 'Commuter benefits', 'Learning stipend'],
    openJobs: 892,
    employeeGrowth: '+8%'
  }, {
          id: '3',
    name: 'Microsoft',
    logo: 'https://logo.clearbit.com/microsoft.com',
    industry: 'Technology',
    size: '200,000+',
    headquarters: 'Redmond, WA',
    founded: '1975',
    rating: 4.4,
    totalReviews: 15230,
    ratings: {
      culture: 4.4,
      workLifeBalance: 4.5,
      compensation: 4.5,
      management: 4.3,
      careerGrowth: 4.3
    },
    salaryRange: {
      min: '$115K',
      max: '$240K',
      median: '$165K'
    },
    benefits: ['Health Insurance', 'Dental', 'Vision', '401k Match', 'Stock Awards', 'Generous PTO'],
    topPerks: ['Xbox discounts', 'Tuition assistance', 'Wellness programs', 'Flexible work'],
    openJobs: 1567,
    employeeGrowth: '+10%'
  }, {
          id: '4',
    name: 'Apple',
    logo: 'https://logo.clearbit.com/apple.com',
    industry: 'Technology',
    size: '150,000+',
    headquarters: 'Cupertino, CA',
    founded: '1976',
    rating: 4.2,
    totalReviews: 11340,
    ratings: {
      culture: 4.3,
      workLifeBalance: 3.9,
      compensation: 4.5,
      management: 4.0,
      careerGrowth: 4.2
    },
    salaryRange: {
      min: '$110K',
      max: '$230K',
      median: '$160K'
    },
    benefits: ['Health Insurance', 'Dental', 'Vision', '401k Match', 'RSUs', 'Product discounts'],
    topPerks: ['Product discounts', 'On-site fitness', 'Education reimbursement', 'Wellness'],
    openJobs: 743,
    employeeGrowth: '+5%'
  }, {
          id: '5',
    name: 'Amazon',
    logo: 'https://logo.clearbit.com/amazon.com',
    industry: 'Technology/E-commerce',
    size: '300,000+',
    headquarters: 'Seattle, WA',
    founded: '1994',
    rating: 3.9,
    totalReviews: 18750,
    ratings: {
      culture: 3.8,
      workLifeBalance: 3.5,
      compensation: 4.3,
      management: 3.7,
      careerGrowth: 4.1
    },
    salaryRange: {
      min: '$100K',
      max: '$220K',
      median: '$150K'
    },
    benefits: ['Health Insurance', 'Dental', 'Vision', '401k Match', 'Stock Options', 'Parental Leave'],
    topPerks: ['Career development', 'Amazon discounts', 'Tuition assistance', 'Commuter benefits'],
    openJobs: 2341,
    employeeGrowth: '+15%'
  }
]

export function CompareCompaniesClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedCompanies, setSelectedCompanies] = useState<Company[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    // Load companies from URL params
    const ids = searchParams?.get('ids')?.split(',') || []
    if (ids.length > 0) {
      const companies = ids
        .map(id => mockCompanies.find(c => c.id === id))
        .filter(Boolean) as Company[]
      setSelectedCompanies(companies.slice(0, 3))
    }
  }, [searchParams])

  const addCompany = (company: Company) => {
    if (selectedCompanies.length < 3 && !selectedCompanies.find(c => c.id === company.id)) {
      const newSelection = [...selectedCompanies, company]
      setSelectedCompanies(newSelection)
      setShowSearch(false)
      setSearchQuery('')
      
      // Update URL
      const ids = newSelection.map(c => c.id).join(',')
      router.push(`/companies/compare?ids=${ids}`)
    }
  }

  const removeCompany = (companyId: string) => {
    const newSelection = selectedCompanies.filter(c => c.id !== companyId)
    setSelectedCompanies(newSelection)
    
    // Update URL
    if (newSelection.length > 0) {
      const ids = newSelection.map(c => c.id).join(',')
      router.push(`/companies/compare?ids=${ids}`)
    } else {
      router.push('/companies/compare')
    }
  }

  const filteredCompanies = mockCompanies.filter(company =>
    company.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
    !selectedCompanies.find(c => c.id === company.id)
  )

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(star => (
        <Star
          key={star}
          className={`w-4 h-4 ${
            star <= rating
              ? 'fill-yellow-400 text-yellow-400'
              : 'text-gray-300'
          }`}
        />
      ))}
    </div>
  )

  return (
    <main className="flex-1 max-w-[1400px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Building2 className="w-8 h-8 text-blue-700" />
          Compare Companies
        </h1>
        <p className="text-gray-600">
          Compare up to 3 companies side-by-side to find your best fit
        </p>
      </div>

      {/* Company Selection */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {[0, 1, 2].map(index => (
          <div key={index} className="bg-white rounded-lg border-2 border-dashed border-gray-300 p-6">
            {selectedCompanies[index] ? (
              <div className="text-center">
                <button
                  onClick={() => removeCompany(selectedCompanies[index].id)}
                  className="absolute top-2 right-2 p-1 hover:bg-gray-100 rounded-full transition"
                >
                  <X className="w-4 h-4 text-gray-600" />
                </button>
                <img
                  src={selectedCompanies[index].logo}
                  alt={selectedCompanies[index].name}
                  className="w-16 h-16 mx-auto mb-3 rounded-lg border border-gray-200"
                />
                <h3 className="font-bold text-gray-900">
                  {selectedCompanies[index].name}
                </h3>
                <p className="text-sm text-gray-600">
                  {selectedCompanies[index].industry}
                </p>
              </div>
            ) : (
              <button
                onClick={() => setShowSearch(true)}
                className="w-full h-full min-h-[120px] flex flex-col items-center justify-center gap-2 text-gray-500 hover:text-blue-700 hover:border-blue-700 transition"
              >
                <Plus className="w-8 h-8" />
                <span className="font-semibold">Add Company</span>
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Search Modal */}
      {showSearch && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-20">
          <div className="bg-white rounded-lg border border-gray-200 w-full max-w-2xl mx-4">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Select a Company</h3>
              <button
                onClick={() => {
                  setShowSearch(false)
                  setSearchQuery('')
                }}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="p-4">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search companies..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900"
                  autoFocus
                />
              </div>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredCompanies.map(company => (
                  <button
                    key={company.id}
                    onClick={() => addCompany(company)}
                    className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 rounded-lg transition"
                  >
                    <img
                      src={company.logo}
                      alt={company.name}
                      className="w-12 h-12 rounded-lg border border-gray-200"
                    />
                    <div className="flex-1 text-left">
                      <h4 className="font-bold text-gray-900">{company.name}</h4>
                      <p className="text-sm text-gray-600">{company.industry}</p>
                    </div>
                    <Plus className="w-5 h-5 text-blue-700" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comparison Table */}
      {selectedCompanies.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900 sticky left-0 bg-gray-50">
                    Metric
                  </th>
                  {selectedCompanies.map(company => (
                    <th key={company.id} className="px-6 py-4 text-center">
                      <img
                        src={company.logo}
                        alt={company.name}
                        className="w-12 h-12 mx-auto mb-2 rounded-lg border border-gray-200"
                      />
                      <span className="font-bold text-gray-900">{company.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {/* Overall Rating */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-yellow-400" />
                      Overall Rating
                    </div>
                  </td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-2xl font-bold text-gray-900">
                          {company.rating.toFixed(1)}
                        </span>
                        {renderStars(company.rating)}
                        <span className="text-xs text-gray-600">
                          {company.totalReviews.toLocaleString()} reviews
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Company Size */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-700" />
                      Company Size
                    </div>
                  </td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <span className="text-gray-900 font-semibold">{company.size}</span>
                      <p className="text-xs text-green-600 mt-1">{company.employeeGrowth} YoY</p>
                    </td>
                  ))}
                </tr>

                {/* Headquarters */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-700" />
                      Headquarters
                    </div>
                  </td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center text-gray-900">
                      {company.headquarters}
                    </td>
                  ))}
                </tr>

                {/* Salary Range */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      Salary Range
                    </div>
                  </td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <div className="text-gray-900">
                        <p className="font-bold text-green-600">{company.salaryRange.median}</p>
                        <p className="text-xs text-gray-600">
                          {company.salaryRange.min} - {company.salaryRange.max}
                        </p>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Culture Rating */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">Culture & Values</td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <span className="text-lg font-bold text-gray-900">
                        {company.ratings.culture.toFixed(1)}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Work-Life Balance */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">Work-Life Balance</td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <span className="text-lg font-bold text-gray-900">
                        {company.ratings.workLifeBalance.toFixed(1)}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Compensation */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">Compensation & Benefits</td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <span className="text-lg font-bold text-gray-900">
                        {company.ratings.compensation.toFixed(1)}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Career Growth */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-blue-700" />
                      Career Growth
                    </div>
                  </td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <span className="text-lg font-bold text-gray-900">
                        {company.ratings.careerGrowth.toFixed(1)}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Open Jobs */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">Open Positions</td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4 text-center">
                      <span className="text-lg font-bold text-blue-700">
                        {company.openJobs.toLocaleString()}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Top Perks */}
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-gray-900 sticky left-0 bg-white">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-blue-700" />
                      Top Perks
                    </div>
                  </td>
                  {selectedCompanies.map(company => (
                    <td key={company.id} className="px-6 py-4">
                      <div className="flex flex-wrap gap-2 justify-center">
                        {company.topPerks.map((perk, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full"
                          >
                            {perk}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Actions */}
          <div className="p-6 bg-gray-50 border-t border-gray-200">
            <div className="flex gap-4 justify-center">
              {selectedCompanies.map(company => (
                <button
                  key={company.id}
                  onClick={() => router.push(`/companies/${company.id}`)}
                  className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition"
                >
                  View {company.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {selectedCompanies.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            Start Comparing Companies
          </h3>
          <p className="text-gray-600 mb-6">
            Select up to 3 companies to compare side-by-side
          </p>
          <button
            onClick={() => setShowSearch(true)}
            className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition inline-flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Company
          </button>
        </div>
      )}
    </main>
  )
}
