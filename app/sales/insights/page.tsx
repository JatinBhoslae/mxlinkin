'use client';

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Users,
  Target,
  Activity,
  CheckCircle
} from 'lucide-react';
import { PlatformAppShell } from '@/components/PlatformAppShell';

export default function SalesInsightsPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30');

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  async function fetchAnalytics() {
    try {
      setLoading(true);
      const res = await fetch(`/api/sales/analytics?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch analytics');

      const data = await res.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <PlatformAppShell showSidebar={false}>
        <div className="min-h-[60vh] bg-[#f3f2ef] flex items-center justify-center">
          <div className="animate-spin">
            <BarChart3 className="w-12 h-12 text-blue-600" />
          </div>
        </div>
      </PlatformAppShell>
    );
  }

  if (!analytics) return null;

  const { kpis, activityBreakdown, scoreDistribution, statusBreakdown, conversionFunnel, topLeads, dailyActivity } = analytics;

  return (
    <PlatformAppShell showSidebar={false}>
      <div className="bg-[#f3f2ef]">
        <div className="max-w-[1128px] mx-auto px-6 py-6">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-1">
              Sales Insights Dashboard
            </h1>
            <p className="text-gray-600 text-sm">
              Track your sales performance and key metrics
            </p>
          </div>

          {/* Period Selector */}
          <div className="mb-6 flex gap-2">
            {['7', '30', '90'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-5 py-2 rounded-full font-semibold text-sm transition-all ${
                  period === p
                    ? 'bg-blue-700 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-500'
                }`}
              >
                {p} Days
              </button>
            ))}
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-3">
                <Users className="w-6 h-6 text-blue-600" />
                <h3 className="text-xs font-semibold text-gray-600">Total Leads</h3>
              </div>
              <p className="text-3xl font-semibold text-gray-900">{kpis.totalLeads}</p>
              <div className="mt-2 flex gap-2">
                <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full">
                  {kpis.hotLeads} Hot
                </span>
                <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full">
                  {kpis.warmLeads} Warm
                </span>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <Target className="w-8 h-8 text-green-600" />
                <h3 className="text-sm font-medium text-slate-600">Conversion Rate</h3>
              </div>
              <p className="text-3xl font-bold text-slate-900">{kpis.conversionRate}%</p>
              <p className="text-sm text-slate-500 mt-2">
                {kpis.convertedLeads} converted
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <Activity className="w-8 h-8 text-purple-600" />
                <h3 className="text-sm font-medium text-slate-600">Total Activities</h3>
              </div>
              <p className="text-3xl font-bold text-slate-900">{kpis.totalActivities}</p>
              <p className="text-sm text-slate-500 mt-2">
                {kpis.activityFrequency} per lead avg
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
              <div className="flex items-center gap-3 mb-3">
                <CheckCircle className="w-8 h-8 text-orange-600" />
                <h3 className="text-sm font-medium text-slate-600">Avg Days to Convert</h3>
              </div>
              <p className="text-3xl font-bold text-slate-900">{kpis.avgDaysToConvert}</p>
              <p className="text-sm text-slate-500 mt-2">days</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Conversion Funnel */}
            <div className="bg-white rounded border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Conversion Funnel
              </h3>
              <div className="space-y-3">
                {Object.entries(statusBreakdown).map(([status, count]: [string, any], idx) => {
                  const width = kpis.totalLeads > 0 ? (count / kpis.totalLeads) * 100 : 0;
                  const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-emerald-500', 'bg-red-500'];
                  
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-slate-700 capitalize">{status}</span>
                        <span className="text-slate-600">{count}</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-3">
                        <div
                          className={`${colors[idx % colors.length]} h-3 rounded-full transition-all`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Score Distribution */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                Score Distribution
              </h3>
              <div className="space-y-3">
                {Object.entries(scoreDistribution).map(([grade, count]: [string, any]) => {
                  const width = kpis.totalLeads > 0 ? (count / kpis.totalLeads) * 100 : 0;
                  const gradeLabel = grade.replace('_', '+').toUpperCase();
                  
                  return (
                    <div key={grade}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-bold text-slate-700">{gradeLabel}</span>
                        <span className="text-slate-600">{count}</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-3">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200 lg:col-span-2">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                Activity Breakdown
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {Object.entries(activityBreakdown).map(([type, count]: [string, any]) => (
                  <div key={type} className="text-center">
                    <div className="bg-blue-50 rounded-lg p-4 mb-2">
                      <p className="text-2xl font-bold text-blue-600">{count}</p>
                    </div>
                    <p className="text-xs font-medium text-slate-600 capitalize">{type}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Leads */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                Top Scoring Leads
              </h3>
              <div className="space-y-3">
                {topLeads.slice(0, 5).map((lead: any) => (
                  <div key={lead.id} className="flex justify-between items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {lead.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{lead.company}</p>
                    </div>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded">
                      {lead.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily Activity Trend */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Daily Activity Trend
            </h3>
            <div className="flex items-end gap-2 h-48">
              {dailyActivity.map((day: any) => {
                const maxCount = Math.max(...dailyActivity.map((d: any) => d.count));
                const height = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center">
                    <div
                      className="w-full bg-blue-500 rounded-t hover:bg-blue-600 transition-colors cursor-pointer"
                      style={{ height: `${height}%` }}
                      title={`${day.count} activities on ${day.date}`}
                    />
                    <p className="text-xs text-slate-500 mt-2 rotate-45 origin-left">
                      {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </PlatformAppShell>
  );
}
