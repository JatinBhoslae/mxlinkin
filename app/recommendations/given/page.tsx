'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { ArrowLeft, Send, AlertCircle, CheckCircle } from 'lucide-react'
import Link from 'next/link'

type RelationType = 'manager' | 'colleague' | 'direct_report' | 'student' | 'teacher' | 'vendor' | 'client' | 'other'

export default function WriteRecommendationPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    recipientName: '',
    recipientTitle: '',
    relationshipType: 'colleague' as RelationType,
    years: '1',
    content: '',
    isPublic: true
  })

  const relationshipTypes: { value: RelationType; label: string }[] = [
    { value: 'manager', label: 'Manager' }, { value: 'colleague', label: 'Colleague' }, { value: 'direct_report', label: 'Direct Report' }, { value: 'student', label: 'Student' }, { value: 'teacher', label: 'Teacher' }, { value: 'vendor', label: 'Vendor/Contractor' }, { value: 'client', label: 'Client' }, { value: 'other', label: 'Other' }
  ]

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
    if (error) setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate
    if (!formData.recipientName.trim()) {
      setError('Please enter recipient name')
      return
    }
    if (formData.content.trim().length < 10) {
      setError('Recommendation must be at least 10 characters')
      return
    }
    if (formData.content.trim().length > 3000) {
      setError('Recommendation cannot exceed 3000 characters')
      return
    }

    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1500))

      // API call would go here
      // const response = await fetch('/api/recommendations/write' }, {
      //   method: 'POST'
      //   headers: { 'Content-Type': 'application/json' }
      //   body: JSON.stringify(formData)
      // })

      setSubmitted(true)
      setTimeout(() => {
        router.push('/recommendations')
      }, 2000)
    } catch (err) {
      setError('Failed to submit recommendation. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Recommendation Submitted
              </h2>
              <p className="text-gray-600 mb-6">
                Your recommendation has been sent successfully
              </p>
              <p className="text-sm text-gray-500">
                Redirecting you back...
              </p>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <>
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <Link href="/recommendations">
            <button className="flex items-center gap-2 text-blue-700 font-semibold mb-6 hover:text-blue-800 transition">
              <ArrowLeft className="w-4 h-4" />
              Back to Recommendations
            </button>
          </Link>

          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Write a Recommendation</h1>
            <p className="text-gray-600">Share feedback about someone's professional skills and qualities</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 text-sm font-medium">{error}</p>
              </div>
            )}
            {/* Main Form Card */}
            <div className="bg-white rounded-lg border border-gray-200 p-8">
              {/* Recipient Information */}
              <div className="mb-8 pb-8 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">About the Person</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      name="recipientName"
                      value={formData.recipientName}
                      onChange={handleChange}
                      placeholder="Full name"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Current Title
                    </label>
                    <input
                      type="text"
                      name="recipientTitle"
                      value={formData.recipientTitle}
                      onChange={handleChange}
                      placeholder="e.g., Product Manager"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Relationship *
                    </label>
                    <select
                      name="relationshipType"
                      value={formData.relationshipType}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    >
                      {relationshipTypes.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Years Worked Together
                    </label>
                    <select
                      name="years"
                      value={formData.years}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(year => (
                        <option key={year} value={year.toString()}>
                          {year}+ year{year > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Recommendation Content */}
              <div className="mb-8">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Your Recommendation</h2>
                <p className="text-sm text-gray-600 mb-6">
                  Share specific examples of how this person demonstrated skills and qualities. Be authentic and specific.
                </p>

                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleChange}
                  placeholder="Write your recommendation here... (e.g., 'I had the pleasure of working with [name] for 2 years. They demonstrated exceptional...')"
                  rows={10}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                />
                <div className="mt-2 text-sm text-gray-500">
                  {formData.content.length} / 3000 characters
                  {formData.content.length} / 3000 characters
                </div>
              </div>

              {/* Visibility Setting */}
              <div className="mb-8 pb-8 border-b border-gray-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isPublic"
                    checked={formData.isPublic}
                    onChange={handleChange}
                    className="w-4 h-4 rounded border-gray-300 text-blue-700 focus:ring-2 focus:ring-blue-500"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">Make this public</p>
                    <p className="text-sm text-gray-600">
                      The person will be notified and it will appear on their profile if they approve
                    </p>
                  </div>
                </label>
              </div>

              {/* Guidelines */}
              <div className="bg-blue-50 rounded-lg p-4 mb-8">
                <h3 className="font-semibold text-blue-900 mb-3 text-sm">Recommendation Guidelines</h3>
                <ul className="text-sm text-blue-800 space-y-2">
                  <li>• Be specific and use examples</li>
                  <li>• Focus on professional qualities and skills</li>
                  <li>• Be honest and authentic</li>
                  <li>• Avoid generic praise</li>
                  <li>• Mention specific accomplishments</li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end">
                <Link href="/recommendations">
                  <button
                    type="button"
                    className="px-6 py-2 border border-gray-300 rounded-full text-gray-900 font-semibold hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full font-semibold transition flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {loading ? 'Sending...' : 'Send Recommendation'}
                </button>
              </div>
            </div>
          </form>
        </main>
      </div>
    </>
  )
}