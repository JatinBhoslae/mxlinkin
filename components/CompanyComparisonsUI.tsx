'use client'

import { useState, useEffect } from 'react'
import { Building2, TrendingUp, Users, DollarSign, MapPin, Search, X, Loader } from 'lucide-react'

interface CompanyMetrics {
  id: string
  name: string
  logo?: string
  industry: string
  location: string
  size: string
  foundedYear: number
  website?: string
  description: string
  metrics: {
    avgSalary: number
    employeeCount: number
    growthRate: number
    reviewScore: number
    cultureScore: number
    benefitsScore: number
  }
}

interface Comparison {
  id: string
  companies: CompanyMetrics[]
  createdAt: string
}

export function CompanyComparisonsUI() {
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<CompanyMetrics[]>([])
  const [selectedCompanies, setSelectedCompanies] = useState<CompanyMetrics[]>([])
  const [comparisons, setComparisons] = useState<Comparison[]>([])
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)

  // Search companies
  const searchCompanies = async (query: string) => {
    if (query.length < 2) {
      setSuggestions([])
      return
    }

    try {
      setSearching(true)
      const response = await fetch('/api/companies/compare', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!response.ok) throw new Error('Failed to search companies')

      const data = await response.json()
      setSuggestions(data.companies?.filter((c: CompanyMetrics) =>
        c.name.toLowerCase().includes(query.toLowerCase())
      ) || [])
    } catch (err) {
      console.error(err)
    } finally {
      setSearching(false)
    }
  }

  // Add company to comparison
  const addCompany = (company: CompanyMetrics) => {
    if (selectedCompanies.some((c) => c.id === company.id)) return
    if (selectedCompanies.length >= 4) {
      alert('You can compare up to 4 companies')
      return
    }
    setSelectedCompanies([...selectedCompanies, company])
    setSuggestions([])
    setSearchQuery('')
  }

  // Remove company from comparison
  const removeCompany = (companyId: string) => {
    setSelectedCompanies(selectedCompanies.filter((c) => c.id !== companyId))
  }

  // Create comparison
  const createComparison = async () => {
    if (selectedCompanies.length < 2) {
      alert('Select at least 2 companies to compare')
      return
    }

    try {
      setLoading(true)
      const response = await fetch('/api/companies/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyIds: selectedCompanies.map((c) => c.id),
        }),
      })

      if (!response.ok) throw new Error('Failed to create comparison')

      const data = await response.json()
      setComparisons([data.comparison, ...comparisons])
      setSelectedCompanies([])
    } catch (err) {
      alert('Failed to create comparison')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      searchCompanies(searchQuery)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const metricCard = (label: string, value: any, unit: string = '') => (
    <div className="text-center p-3 bg-gray-50 rounded-lg">
      <p className="text-xs text-gray-600 font-semibold uppercase">{label}</p>
      <p className="text-lg font-bold text-gray-900 mt-1">
        {typeof value === 'number' ? value.toLocaleString() : value}
        {unit}
      </p>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Compare Companies</h3>

        <div className="relative mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search companies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
              {suggestions.slice(0, 5).map((company) => (
                <button
                  key={company.id}
                  onClick={() => addCompany(company)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    {company.logo && (
                      <img
                        src={company.logo}
                        alt={company.name}
                        className="h-8 w-8 rounded"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">{company.name}</p>
                      <p className="text-xs text-gray-600">{company.industry}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Companies */}
        {selectedCompanies.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {selectedCompanies.map((company) => (
              <div
                key={company.id}
                className="flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold"
              >
                {company.name}
                <button
                  onClick={() => removeCompany(company.id)}
                  className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={createComparison}
          disabled={selectedCompanies.length < 2 || loading}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="h-4 w-4 animate-spin" />
              Creating Comparison...
            </>
          ) : (
            <>
              <TrendingUp className="h-4 w-4" />
              Compare ({selectedCompanies.length}/4)
            </>
          )}
        </button>
      </div>

      {/* Comparisons List */}
      <div className="space-y-4">
        {comparisons.length === 0 ? (
          <div className="text-center py-8 text-gray-600">
            <p>No comparisons yet. Select companies above to compare.</p>
          </div>
        ) : (
          comparisons.map((comparison) => (
            <div
              key={comparison.id}
              className="bg-white border border-gray-200 rounded-lg p-4 overflow-x-auto"
            >
              {/* Comparison Grid */}
              <div className="grid auto-cols-fr gap-4 min-w-min">
                {/* Header */}
                <div className="sticky left-0 bg-gray-50 rounded-lg p-4 font-semibold text-gray-900 z-10">
                  Metric
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-start gap-2">
                      {company.logo && (
                        <img
                          src={company.logo}
                          alt={company.name}
                          className="h-6 w-6 rounded"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm">
                          {company.name}
                        </p>
                        <p className="text-xs text-gray-600">{company.industry}</p>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Average Salary */}
                <div className="sticky left-0 bg-white p-4 font-semibold text-gray-900 border-t">
                  Average Salary
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-white p-4 border-t">
                    <p className="font-semibold text-gray-900">
                      ${(company.metrics.avgSalary / 1000).toFixed(0)}K
                    </p>
                  </div>
                ))}

                {/* Employee Count */}
                <div className="sticky left-0 bg-white p-4 font-semibold text-gray-900 border-t">
                  Employees
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-white p-4 border-t">
                    <p className="font-semibold text-gray-900">
                      {company.metrics.employeeCount.toLocaleString()}
                    </p>
                  </div>
                ))}

                {/* Growth Rate */}
                <div className="sticky left-0 bg-white p-4 font-semibold text-gray-900 border-t">
                  Growth Rate
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-white p-4 border-t">
                    <p className="font-semibold text-green-600">
                      {company.metrics.growthRate}%
                    </p>
                  </div>
                ))}

                {/* Review Score */}
                <div className="sticky left-0 bg-white p-4 font-semibold text-gray-900 border-t">
                  Review Score
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-white p-4 border-t">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900">
                        {company.metrics.reviewScore.toFixed(1)}
                      </p>
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-yellow-400 h-2 rounded-full"
                          style={{
                            width: `${(company.metrics.reviewScore / 5) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Culture Score */}
                <div className="sticky left-0 bg-white p-4 font-semibold text-gray-900 border-t">
                  Culture Score
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-white p-4 border-t">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900">
                        {company.metrics.cultureScore}%
                      </p>
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full"
                          style={{
                            width: `${company.metrics.cultureScore}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Benefits Score */}
                <div className="sticky left-0 bg-white p-4 font-semibold text-gray-900 border-t">
                  Benefits Score
                </div>
                {comparison.companies.map((company) => (
                  <div key={company.id} className="bg-white p-4 border-t">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900">
                        {company.metrics.benefitsScore}%
                      </p>
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full"
                          style={{
                            width: `${company.metrics.benefitsScore}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
