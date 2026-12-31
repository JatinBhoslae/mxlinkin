'use client'

import { useState, useEffect } from 'react'
import { Crown, Check, Zap, Users, Eye, MessageSquare } from 'lucide-react'

interface PremiumTier {
  id: string
  name: string
  price: number
  interval: string
  features: string[]
  highlighted?: boolean
}

const tiers: PremiumTier[] = [
  {
    id: 'career',
    name: 'Career',
    price: 29.99,
    interval: 'month',
    features: [
      '5 InMail credits per month',
      'See who viewed your profile',
      'Job insights and salary info',
      'Online video courses',
      'Profile visibility boost',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    price: 59.99,
    interval: 'month',
    highlighted: true,
    features: [
      '15 InMail credits per month',
      'Unlimited people browsing',
      'Advanced search filters',
      'Business insights',
      '1-year job seeker badge',
      'Compare profiles',
    ],
  },
  {
    id: 'sales',
    name: 'Sales Navigator',
    price: 99.99,
    interval: 'month',
    features: [
      '50 InMail credits per month',
      'Advanced lead search',
      'Real-time sales updates',
      'CRM integration',
      'TeamLink network access',
      'Lead recommendations',
    ],
  },
  {
    id: 'recruiter',
    name: 'Recruiter Lite',
    price: 119.99,
    interval: 'month',
    features: [
      '30 InMail credits per month',
      'Advanced candidate search',
      'Applicant tracking',
      'Talent pool projects',
      'Smart suggestions',
      'Collaboration tools',
    ],
  },
]

export function PremiumPlans() {
  const [currentPlan, setCurrentPlan] = useState<string | null>(null)

  useEffect(() => {
    // Fetch user's current subscription
    fetch('/api/premium/subscription')
      .then((res) => res.json())
      .then((data) => setCurrentPlan(data.plan))
      .catch(console.error)
  }, [])

  const handleSubscribe = async (tierId: string) => {
    try {
      const response = await fetch('/api/premium/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: tierId }),
      })

      const data = await response.json()

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      }
    } catch (error) {
      console.error('Subscription error:', error)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-600 text-white px-6 py-2 rounded-full mb-4">
          <Crown className="w-5 h-5" />
          <span className="font-semibold">Premium Plans</span>
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Unlock Your Professional Potential
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Choose the plan that fits your goals and take your career to the next level
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {tiers.map((tier) => (
          <div
            key={tier.id}
            className={`bg-white rounded-lg border-2 p-6 relative ${
              tier.highlighted
                ? 'border-amber-500 shadow-xl scale-105'
                : 'border-gray-200 shadow-sm'
            }`}
          >
            {tier.highlighted && (
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <span className="bg-gradient-to-r from-amber-500 to-yellow-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                  Most Popular
                </span>
              </div>
            )}

            <div className="text-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">{tier.name}</h3>
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-4xl font-bold text-gray-900">${tier.price}</span>
                <span className="text-gray-600">/{tier.interval}</span>
              </div>
            </div>

            <ul className="space-y-3 mb-8">
              {tier.features.map((feature, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSubscribe(tier.id)}
              disabled={currentPlan === tier.id}
              className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                currentPlan === tier.id
                  ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                  : tier.highlighted
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-600 text-white hover:from-amber-600 hover:to-yellow-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {currentPlan === tier.id ? 'Current Plan' : 'Get Started'}
            </button>
          </div>
        ))}
      </div>

      {/* Benefits */}
      <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
          Why Go Premium?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Direct Messaging</h3>
            <p className="text-sm text-gray-600">
              Reach anyone with InMail, even if you're not connected
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Eye className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Profile Insights</h3>
            <p className="text-sm text-gray-600">
              See exactly who's been viewing your profile
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Zap className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Priority Access</h3>
            <p className="text-sm text-gray-600">
              Stand out with featured profile placement
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Advanced Networking</h3>
            <p className="text-sm text-gray-600">
              Unlimited search and connection suggestions
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
