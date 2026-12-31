'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Users, Heart, Globe, Award, TrendingUp, DollarSign, Clock, Coffee, Zap, Target, BookOpen } from 'lucide-react'

interface CultureData {
  values: Array<{ icon: any; title: string; description: string }>,
  diversity: {
    gender: { male: number; female: number; nonBinary: number },
    ethnicity: Record<string, number>,
    veteranStatus: number,
    lgbtq: number
  },
  benefits: Array<{ category: string; items: string[] }>,
  perks: string[],
  workEnvironment: {
    remote: number,
    hybrid: number,
    office: number
  },
  employeeTestimonials: Array<{
    id: string,
    quote: string,
    author: string,
    role: string,
    yearsAtCompany: string
  }>
}

export default function CompanyCulturePage() {
  const params = useParams()
  const router = useRouter()
  const companyId = params?.id as string

  const [company, setCompany] = useState<any>(null)
  const [culture, setCulture] = useState<CultureData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      await new Promise(resolve => setTimeout(resolve, 900))
      
      setCompany({
        id: companyId,
        name: 'Google',
        logo: 'https://logo.clearbit.com/google.com',
        industry: 'Technology',
        size: '10,000+ employees'
      })

      setCulture({
        values: [
          {
            icon: Users,
            title: 'Focus on the user',
            description: 'Everything we do starts with the user experience and works backward from there.'
          }, {
            icon: Zap,
            title: 'Move fast and innovate',
            description: 'We believe in rapid iteration and learning from failures to build better products.'
          }, {
            icon: Globe,
            title: 'Think globally',
            description: 'Our products serve billions of people across every corner of the globe.'
          }, {
            icon: Heart,
            title: 'Do the right thing',
            description: 'We hold ourselves to the highest ethical standards in everything we build.'
          }, {
            icon: Target,
            title: 'Aim for excellence',
            description: 'We set ambitious goals and work tirelessly to exceed expectations.'
          }, {
            icon: BookOpen,
            title: 'Never stop learning',
            description: 'We invest heavily in employee growth and continuous learning opportunities.'
          }
        ],
        diversity: {
          gender: { male: 68, female: 31, nonBinary: 1 },
          ethnicity: {
            'Asian': 41,
            'White': 39,
            'Hispanic/Latino': 7,
            'Black': 4,
            'Multiracial': 6,
            'Other': 3
          },
          veteranStatus: 5,
          lgbtq: 7
        },
        benefits: [
          {
            category: 'Health & Wellness',
            items: [
              'Comprehensive health, dental, and vision insurance',
              'Mental health support and counseling',
              'On-site fitness centers and wellness programs',
              'Healthy meals and snacks',
              'Annual wellness stipend'
            ]
          }, {
            category: 'Work-Life Balance',
            items: [
              'Flexible work arrangements',
              'Generous paid time off',
              'Paid parental leave (up to 18 weeks)',
              'Sabbatical opportunities',
              'Remote work options'
            ]
          }, {
            category: 'Financial Benefits',
            items: [
              'Competitive salary and equity packages',
              '401(k) matching',
              'Performance bonuses',
              'Employee stock purchase plan',
              'Tuition reimbursement'
            ]
          }, {
            category: 'Professional Development',
            items: [
              'Internal learning programs',
              'Conference and training budget',
              'Mentorship opportunities',
              'Internal mobility and career paths',
              'Leadership development programs'
            ]
          }
        ],
        perks: [
          'Free gourmet meals daily',
          'On-site massage and spa services',
          'Commuter benefits and shuttle service',
          'Pet-friendly offices',
          'Game rooms and recreation areas',
          'Bike repair and storage',
          'Dry cleaning services',
          'Electric vehicle charging',
          'On-site childcare',
          'Employee discount programs'
        ],
        workEnvironment: {
          remote: 25,
          hybrid: 60,
          office: 15
        },
        employeeTestimonials: [
          {
            id: '1',
            quote: 'The culture here truly empowers you to do your best work. I\'ve never felt more supported in my career growth.',
            author: 'Sarah Chen',
            role: 'Senior Product Manager',
            yearsAtCompany: '4 years'
          }, {
          id: '2',
            quote: 'Working with incredibly talented people from around the world has been transformative. The collaborative environment is unmatched.',
            author: 'Marcus Johnson',
            role: 'Engineering Manager',
            yearsAtCompany: '6 years'
          }, {
          id: '3',
            quote: 'Google genuinely cares about employee wellbeing. The benefits and work-life balance support have been life-changing.',
            author: 'Priya Patel',
            role: 'UX Designer',
            yearsAtCompany: '2 years'
          }
        ]
      })

      setLoading(false)
    }

    fetchData()
  }, [companyId])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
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
                  {company?.name} Culture & Values
                </h1>
                <p className="text-gray-600">
                  Learn about our culture, values, and what makes us unique
                </p>
              </div>
            </div>
          </div>

          {/* Core Values */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Our Core Values</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {culture?.values.map((value, index) => {
                const Icon = value.icon
                return (
                  <div
                    key={index}
                    className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                  >
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6 text-blue-700" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {value.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      {value.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Work Environment */}
          <section className="mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Work Environment</h2>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700 font-semibold">Remote</span>
                    <span className="text-gray-900 font-bold">{culture?.workEnvironment.remote}%</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-600 rounded-full"
                      style={{ width: `${culture?.workEnvironment.remote}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700 font-semibold">Hybrid</span>
                    <span className="text-gray-900 font-bold">{culture?.workEnvironment.hybrid}%</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${culture?.workEnvironment.hybrid}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700 font-semibold">In-Office</span>
                    <span className="text-gray-900 font-bold">{culture?.workEnvironment.office}%</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-600 rounded-full"
                      style={{ width: `${culture?.workEnvironment.office}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Diversity & Inclusion */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Diversity & Inclusion</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Gender Diversity */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-bold text-gray-900 mb-4">Gender Diversity</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Male</span>
                    <span className="font-bold text-gray-900">{culture?.diversity.gender.male}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Female</span>
                    <span className="font-bold text-gray-900">{culture?.diversity.gender.female}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Non-Binary</span>
                    <span className="font-bold text-gray-900">{culture?.diversity.gender.nonBinary}%</span>
                  </div>
                </div>
              </div>

              {/* Ethnic Diversity */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-bold text-gray-900 mb-4">Ethnic Diversity</h3>
                <div className="space-y-3">
                  {culture?.diversity.ethnicity && Object.entries(culture.diversity.ethnicity).map(([ethnicity, percentage]) => (
                    <div key={ethnicity} className="flex items-center justify-between">
                      <span className="text-gray-700">{ethnicity}</span>
                      <span className="font-bold text-gray-900">{percentage}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Award className="w-6 h-6 text-blue-700" />
                  <h3 className="font-bold text-gray-900">Veterans</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">{culture?.diversity.veteranStatus}%</p>
                <p className="text-sm text-gray-600">of our workforce</p>
              </div>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center gap-3 mb-2">
                  <Heart className="w-6 h-6 text-blue-700" />
                  <h3 className="font-bold text-gray-900">LGBTQ+</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">{culture?.diversity.lgbtq}%</p>
                <p className="text-sm text-gray-600">of our workforce</p>
              </div>
            </div>
          </section>

          {/* Benefits & Perks */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Benefits & Perks</h2>
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {culture?.benefits.map((benefit, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg border border-gray-200 p-6"
                >
                  <h3 className="font-bold text-gray-900 mb-4">{benefit.category}</h3>
                  <ul className="space-y-2">
                    {benefit.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-gray-700">
                        <span className="text-blue-700 mt-1">✓</span>
                        <span className="text-sm">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Additional Perks */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Coffee className="w-5 h-5 text-blue-700" />
                Additional Perks
              </h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {culture?.perks.map((perk, index) => (
                  <div
                    key={index}
                    className="px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm"
                  >
                    {perk}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Employee Testimonials */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">What Employees Say</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {culture?.employeeTestimonials.map(testimonial => (
                <div
                  key={testimonial.id}
                  className="bg-white rounded-lg border border-gray-200 p-6"
                >
                  <p className="text-gray-700 italic mb-4">
                    "{testimonial.quote}"
                  </p>
                  <div className="pt-4 border-t border-gray-200">
                    <p className="font-bold text-gray-900">{testimonial.author}</p>
                    <p className="text-sm text-gray-600">{testimonial.role}</p>
                    <p className="text-sm text-gray-500 mt-1">{testimonial.yearsAtCompany}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CTA */}
          <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-lg p-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Ready to Join Our Team?</h2>
            <p className="text-blue-100 mb-6">
              Explore open positions and become part of our amazing culture
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push(`/companies/${companyId}`)}
                className="px-6 py-3 bg-white text-blue-700 rounded-lg font-semibold hover:bg-blue-50 transition"
              >
                View Company Page
              </button>
              <button
                onClick={() => router.push('/jobs')}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-500 transition"
              >
                See Open Jobs
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
