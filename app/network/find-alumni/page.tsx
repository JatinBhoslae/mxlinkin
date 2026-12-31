'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { GraduationCap, Building2, MapPin, Users, UserPlus, Search, Filter } from 'lucide-react'
import Link from 'next/link'

interface AlumniProfile {
  id: string,
  name: string,
  headline: string,
  location: string
  school?: string
  company?: string
  graduationYear?: number,
  mutualConnections: number,
  isConnected: boolean
}

export default function FindAlumniPage() {
  const { data: session } = useSession()
  const [alumni, setAlumni] = useState<AlumniProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'school' | 'company'>('school')
  const [selectedSchool, setSelectedSchool] = useState('')
  const [selectedCompany, setSelectedCompany] = useState('')

  const schools = ['Stanford University', 'MIT', 'UC Berkeley', 'Harvard', 'Yale']
  const companies = ['Google', 'Meta', 'Apple', 'Amazon', 'Microsoft']

  useEffect(() => {
    fetchAlumni()
  }, [filterType, selectedSchool, selectedCompany])

  const fetchAlumni = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Mock data
      const mockAlumni: AlumniProfile[] = filterType === 'school' ? [
        {
          id: '1',
          name: 'Sarah Chen',
          headline: 'Product Lead at Vercel | ex-Google',
          location: 'San Francisco, CA',
          school: 'Stanford University',
          graduationYear: 2018,
          mutualConnections: 12,
          isConnected: false
        }, {
          id: '2',
          name: 'Marcus Johnson',
          headline: 'Engineering Manager at Google',
          location: 'Seattle, WA',
          school: 'Stanford University',
          graduationYear: 2017,
          mutualConnections: 8,
          isConnected: false
        }, {
          id: '3',
          name: 'Emily Rodriguez',
          headline: 'UX Lead | Design Systems Architect',
          location: 'New York, NY',
          school: 'Stanford University',
          graduationYear: 2019,
          mutualConnections: 15,
          isConnected: true
        }, {
          id: '4',
          name: 'David Park',
          headline: 'Data Science Lead at Meta',
          location: 'Austin, TX',
          school: 'Stanford University',
          graduationYear: 2016,
          mutualConnections: 6,
          isConnected: false
        }, {
          id: '5',
          name: 'Jessica Lee',
          headline: 'Product Manager at Stripe',
          location: 'Los Angeles, CA',
          school: 'Stanford University',
          graduationYear: 2020,
          mutualConnections: 10,
          isConnected: false
        }, {
          id: '6',
          name: 'Alex Rivera',
          headline: 'CEO at TechStartup | Forbes 30 Under 30',
          location: 'Boston, MA',
          school: 'Stanford University',
          graduationYear: 2015,
          mutualConnections: 22,
          isConnected: false
        }
      ] : [
        {
          id: '7',
          name: 'Jennifer Martinez',
          headline: 'Senior Product Designer',
          location: 'Mountain View, CA',
          company: 'Google',
          mutualConnections: 14,
          isConnected: false
        }, {
          id: '8',
          name: 'Robert Taylor',
          headline: 'DevOps Engineer',
          location: 'Sunnyvale, CA',
          company: 'Google',
          mutualConnections: 9,
          isConnected: false
        }, {
          id: '9',
          name: 'Amanda White',
          headline: 'HR Manager | Talent Acquisition',
          location: 'Palo Alto, CA',
          company: 'Google',
          mutualConnections: 5,
          isConnected: false
        }, {
          id: '10',
          name: 'James Wilson',
          headline: 'Full Stack Developer',
          location: 'San Jose, CA',
          company: 'Google',
          mutualConnections: 7,
          isConnected: true
        }
      ]

      setAlumni(mockAlumni)
    } catch (error) {
      console.error('Failed to fetch alumni:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleConnect = async (id: string) => {
    setAlumni(alumni.map(a =>
      a.id === id ? { ...a, isConnected: true } : a
    ))
  }

  const filteredAlumni = alumni.filter(a =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.headline.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const stats = {
    total: alumni.length,
    connected: alumni.filter(a => a.isConnected).length,
    notConnected: alumni.filter(a => !a.isConnected).length
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
            <div className="space-y-4">,
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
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
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">,
          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Find Alumni</h1>
              <p className="text-gray-600">Connect with people from your school or company</p>
            </div>
            <Link href="/network">
              <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition">
                Back to Network
              </button>
            </Link>
          </div>

          {/* Filter Type Toggle */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-5 h-5 text-gray-600" />
              <h2 className="text-lg font-bold text-gray-900">Filter By</h2>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setFilterType('school')}
                className={`flex-1 px-4 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 ${
                  filterType === 'school'
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                }`}
              >
                <GraduationCap className="w-5 h-5" />
                School
              </button>
              <button
                onClick={() => setFilterType('company')}
                className={`flex-1 px-4 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 ${
                  filterType === 'company'
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                }`}
              >
                <Building2 className="w-5 h-5" />
                Company
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm font-semibold text-gray-600 mb-2">Total Alumni</p>
              <p className="text-4xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm font-semibold text-gray-600 mb-2">Connected</p>
              <p className="text-4xl font-bold text-green-700">{stats.connected}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm font-semibold text-gray-600 mb-2">Not Connected</p>
              <p className="text-4xl font-bold text-blue-700">{stats.notConnected}</p>
            </div>
          </div>

          {/* Search */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${filterType === 'school' ? 'school' : 'company'} alumni...`}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Alumni List */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              {filterType === 'school' ? <GraduationCap className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
              {filteredAlumni.length} {filterType === 'school' ? 'School Alumni' : 'Company Colleagues'}
            </h2>

            {filteredAlumni.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredAlumni.map(person => (
                  <div
                    key={person.id}
                    className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                  >
                    <div className="flex gap-4 mb-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">,
                        {person.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link href={`/profiles/${person.id}`}>
                          <h3 className="font-bold text-gray-900 hover:text-blue-700 transition">,
                            {person.name}
                          </h3>
                        </Link>
                        <p className="text-sm text-gray-600 mb-1">{person.headline}</p>
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />,
                          {person.location}
                        </p>
                      </div>
                    </div>

                    {/* School/Company Info */}
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">,
                      {filterType === 'school' ? (
                        <div className="flex items-center gap-2 text-sm">
                          <GraduationCap className="w-4 h-4 text-blue-700" />
                          <span className="font-semibold text-gray-900">{person.school}</span>,
                          {person.graduationYear && (
                            <span className="text-gray-600">• Class of {person.graduationYear}</span>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm">
                          <Building2 className="w-4 h-4 text-blue-700" />
                          <span className="font-semibold text-gray-900">{person.company}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Users className="w-3 h-3" />,
                        {person.mutualConnections} mutual connections
                      </p>
                    </div>

                    {/* Actions */}, {person.isConnected ? (
                      <button
                        disabled
                        className="w-full px-4 py-2 bg-gray-200 text-gray-600 rounded-lg font-semibold cursor-not-allowed"
                      >
                        Connected
                      </button>
                    ) : (
                      <button
                        onClick={() => handleConnect(person.id)}
                        className="w-full px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                      >
                        <UserPlus className="w-4 h-4" />
                        Connect
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">,
                {filterType === 'school' ? (
                  <GraduationCap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                ) : (
                  <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                )}
                <p className="text-gray-600 font-medium mb-2">
                  No alumni found
                </p>
                <p className="text-sm text-gray-500">
                  Try adjusting your search or filters
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}