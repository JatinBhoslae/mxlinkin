'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import {
  TrendingUp,
  Building2,
  MapPin,
  Briefcase,
  Award,
  Info,
  BarChart3,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Star
} from 'lucide-react'

interface SalaryBreakdown {
  baseSalary: number,
  bonus: number,
  stockOptions: number,
  benefits: number
}

interface SalaryComparison {
  category: string,
  yourSalary: number,
  marketAverage: number,
  percentile: number
}

interface SalaryTrend {
  year: string,
  salary: number
}

export default function SalaryInsightsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [yourRole] = useState('Senior Software Engineer')
  const [location] = useState('San Francisco, CA')
  const [yearsExperience] = useState(8)
  const [salaryBreakdown] = useState<SalaryBreakdown>({
    baseSalary: 165000,
    bonus: 25000,
    stockOptions: 40000,
    benefits: 15000
  })
  const [comparisons, setComparisons] = useState<SalaryComparison[]>([])
  const [salaryTrends, setSalaryTrends] = useState<SalaryTrend[]>([])

      useEffect(() => {
    let isMounted = true
    const loadInsights = async () => {
      await new Promise((resolve) => setTimeout(resolve, 900))
      if (!isMounted) return

      setComparisons([
        {
          category: 'Same Role, Same Location',
          yourSalary: 165000,
          marketAverage: 155000,
          percentile: 75,
        },
        {
          category: 'Same Role, Similar Experience',
          yourSalary: 165000,
          marketAverage: 158000,
          percentile: 68,
        },
        {
          category: 'Same Company Size',
          yourSalary: 165000,
          marketAverage: 162000,
          percentile: 55,
        },
        {
          category: 'Same Industry',
          yourSalary: 165000,
          marketAverage: 150000,
          percentile: 78,
        },
      ])

      setSalaryTrends([
        { year: '2021', salary: 125000 },
        { year: '2022', salary: 135000 },
        { year: '2023', salary: 148000 },
        { year: '2024', salary: 155000 },
        { year: '2025', salary: 162000 },
        { year: '2026', salary: 170000 },
      ])

      setLoading(false)
    }

    void loadInsights()
    return () => {
      isMounted = false
    }
  }, [])

  const formatSalary = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const getTotalCompensation = () => {
    return Object.values(salaryBreakdown).reduce((sum, value) => sum + value, 0)
  }

    const maxTrendSalary = Math.max(...salaryTrends.map(t => t.salary))

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        <Header />
        <main className="mx-auto w-full max-w-[1128px] px-4 py-6 sm:px-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-300 rounded w-1/3"></div>
            <div className="h-64 bg-gray-300 rounded"></div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <main className="mx-auto w-full max-w-[1128px] px-4 py-6 sm:px-6">
        {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => router.push('/salary')}
              className="text-blue-700 hover:underline mb-4 flex items-center gap-2"
            >
              ← Back to Salary Overview
            </button>
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <BarChart3 className="w-8 h-8 text-blue-700" />
              Your Salary Insights
            </h1>
            <p className="text-gray-600">
              Personalized analysis based on your profile and market data
            </p>
          </div>

          {/* Your Profile Summary */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Your Profile</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3">
                <Briefcase className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="text-sm text-gray-600">Role</p>
                  <p className="font-semibold text-gray-900">{yourRole}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="font-semibold text-gray-900">{location}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="text-sm text-gray-600">Experience</p>
                  <p className="font-semibold text-gray-900">{yearsExperience} years</p>
                </div>
              </div>
            </div>
          </div>

          {/* Total Compensation */}
          <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg p-8 mb-8 text-white">
            <h2 className="text-2xl font-bold mb-6">Your Total Compensation</h2>
            <div className="text-5xl font-bold mb-8">,
              {formatSalary(getTotalCompensation())}
              <span className="text-lg text-blue-100 font-normal ml-3">per year</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white bg-opacity-20 rounded-lg p-4 backdrop-blur-sm">
                <p className="text-blue-100 text-sm mb-2">Base Salary</p>
                <p className="text-2xl font-bold">{formatSalary(salaryBreakdown.baseSalary)}</p>
                <p className="text-blue-100 text-xs mt-1">,
                  {((salaryBreakdown.baseSalary / getTotalCompensation()) * 100).toFixed(0)}% of total
                </p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-4 backdrop-blur-sm">
                <p className="text-blue-100 text-sm mb-2">Annual Bonus</p>
                <p className="text-2xl font-bold">{formatSalary(salaryBreakdown.bonus)}</p>
                <p className="text-blue-100 text-xs mt-1">,
                  {((salaryBreakdown.bonus / getTotalCompensation()) * 100).toFixed(0)}% of total
                </p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-4 backdrop-blur-sm">
                <p className="text-blue-100 text-sm mb-2">Stock Options</p>
                <p className="text-2xl font-bold">{formatSalary(salaryBreakdown.stockOptions)}</p>
                <p className="text-blue-100 text-xs mt-1">,
                  {((salaryBreakdown.stockOptions / getTotalCompensation()) * 100).toFixed(0)}% of total
                </p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-4 backdrop-blur-sm">
                <p className="text-blue-100 text-sm mb-2">Benefits Value</p>
                <p className="text-2xl font-bold">{formatSalary(salaryBreakdown.benefits)}</p>
                <p className="text-blue-100 text-xs mt-1">,
                  {((salaryBreakdown.benefits / getTotalCompensation()) * 100).toFixed(0)}% of total
                </p>
              </div>
            </div>
          </div>

          {/* Market Comparisons */}
          <div className="bg-white rounded-lg border border-gray-200 mb-8">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Target className="w-6 h-6 text-blue-700" />
                How You Compare to the Market
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Your salary compared to professionals with similar profiles
              </p>
            </div>
            <div className="divide-y divide-gray-200">,
              {comparisons.map((comparison, index) => (
                <div key={index} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="font-bold text-gray-900 mb-1">{comparison.category}</h4>
                      <p className="text-sm text-gray-600">
                        Based on {((index + 1) * 450 + 850).toLocaleString()} data points
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                      comparison.percentile >= 75 
                        ? 'bg-green-100 text-green-700'
                        : comparison.percentile >= 50
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {comparison.percentile}th percentile
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-6 mb-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Your Salary</p>
                      <p className="text-2xl font-bold text-gray-900">,
                        {formatSalary(comparison.yourSalary)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Market Average</p>
                      <p className="text-2xl font-bold text-gray-900">,
                        {formatSalary(comparison.marketAverage)}
                      </p>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${
                          comparison.percentile >= 75 ? 'bg-green-600' : 
                          comparison.percentile >= 50 ? 'bg-yellow-600' : 'bg-red-600'
                        }`}
                        style={{ width: `${comparison.percentile}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-600 mt-2">
                      <span>0th</span>
                      <span>25th</span>
                      <span>50th</span>
                      <span>75th</span>
                      <span>100th</span>
                    </div>
                  </div>
                  {comparison.yourSalary > comparison.marketAverage ? (
                    <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        You&apos;re earning {formatSalary(comparison.yourSalary - comparison.marketAverage)} above market average
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800 flex items-center gap-2">
                        <Info className="w-4 h-4" />
                        Market average is {formatSalary(comparison.marketAverage - comparison.yourSalary)} higher
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Salary Trends */}
          <div className="bg-white rounded-lg border border-gray-200 mb-8">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-blue-700" />
                Salary Trends for Your Role
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Historical data for {yourRole} in {location}
              </p>
            </div>
            <div className="p-6">,
              {/* Simple Bar Chart */}
              <div className="space-y-4">,
                {salaryTrends.map((trend, index) => (
                  <div key={trend.year} className="flex items-center gap-4">
                    <div className="w-16 text-sm font-semibold text-gray-900">,
                      {trend.year}
                    </div>
                    <div className="flex-1 relative">
                      <div className="h-10 bg-gray-200 rounded-lg overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg transition-all flex items-center justify-end pr-3"
                          style={{ width: `${(trend.salary / maxTrendSalary) * 100}%` }}
                        >
                          <span className="text-white font-bold text-sm">
                            {formatSalary(trend.salary)}
                          </span>
                        </div>
                      </div>
                    </div>
                    {index > 0 && (
                      <div className="w-24 text-right">
                        <span className={`text-sm font-semibold flex items-center justify-end gap-1 ${
                          trend.salary > salaryTrends[index - 1].salary 
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}>
                          {trend.salary > salaryTrends[index - 1].salary ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4" />
                          )}, {(((trend.salary - salaryTrends[index - 1].salary) / salaryTrends[index - 1].salary) * 100).toFixed(1)}%
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Average annual growth: {(((salaryTrends[salaryTrends.length - 1].salary - salaryTrends[0].salary) / salaryTrends[0].salary / salaryTrends.length) * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Star className="w-6 h-6 text-blue-700" />
                Recommendations to Increase Your Salary
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Award className="w-5 h-5 text-green-700" />
                    Add High-Value Skills
                  </h4>
                  <p className="text-sm text-gray-600 mb-2">
                    Professionals with AI/ML skills earn 18% more on average
                  </p>
                  <button 
                    onClick={() => router.push('/learning')}
                    className="text-sm text-green-700 font-semibold hover:underline"
                  >
                    Browse courses →
                  </button>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-blue-700" />
                    Consider Alternative Markets
                  </h4>
                  <p className="text-sm text-gray-600 mb-2">
                    Similar roles in Seattle pay 12% more on average
                  </p>
                  <button 
                    onClick={() => router.push('/jobs')}
                    className="text-sm text-blue-700 font-semibold hover:underline"
                  >
                    Explore jobs →
                  </button>
                </div>

                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-700" />
                    Negotiate Your Next Raise
                  </h4>
                  <p className="text-sm text-gray-600 mb-2">
                    You&apos;re in the top 25% - use this data to support your case
                  </p>
                  <button 
                    onClick={() => router.push('/salary/negotiation-tips')}
                    className="text-sm text-purple-700 font-semibold hover:underline"
                  >
                    Get negotiation tips →
                  </button>
                </div>
              </div>
            </div>
          </div>
      </main>
    </div>
  )
}