'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { Header } from '@/components/Header'
import { AnalyticsDashboard } from '@/components/analytics-dashboard'
import { BarChart3 } from 'lucide-react'
import { useFeatureAccess } from '@/contexts/PremiumContext'
import { UpgradePrompt } from '@/components/PremiumGate'

export default function AnalyticsPage() {
  const { hasAccess: hasProfileViews } = useFeatureAccess('profile_views')
  const { hasAccess: hasSalesNav } = useFeatureAccess('sales_navigator')
  const [activeTab, setActiveTab] = useState<'profile' | 'content' | 'jobs' | 'sales'>('profile')

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />

      <main className="mx-auto max-w-[1128px] px-6 py-6">
        <section className="mb-4 overflow-hidden rounded-xl border border-[#d6d6d6] bg-white shadow-sm">
          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e8f3ff]">
                <BarChart3 className="h-5 w-5 text-[#0a66c2]" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#191919]">Analytics</h1>
                <p className="mt-1 text-sm text-[#666666]">See how your professional presence is performing.</p>
              </div>
            </div>

            <div className="-mb-6 overflow-x-auto">
              <div className="flex min-w-max gap-6 border-b border-[#e5e5e5]" role="tablist" aria-label="Analytics categories">
                {([
                  ['profile', 'Profile'],
                  ['content', 'Content'],
                  ['jobs', 'Jobs'],
                  ['sales', 'Sales'],
                ] as const).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    onClick={() => setActiveTab(tab)}
                    className={`border-b-2 px-1 pb-4 text-sm font-semibold transition-colors ${
                      activeTab === tab
                        ? 'border-[#0a66c2] text-[#0a66c2]'
                        : 'border-transparent text-[#666666] hover:text-[#191919]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {activeTab === 'profile' && !hasProfileViews ? (
          <UpgradePrompt feature="profile_views" />
        ) : activeTab === 'sales' && !hasSalesNav ? (
          <UpgradePrompt feature="sales_navigator" />
        ) : (
          <AnalyticsDashboard />
        )}
      </main>
    </div>
  )
}
