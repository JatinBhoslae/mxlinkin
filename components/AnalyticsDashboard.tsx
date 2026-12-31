'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { Download, RefreshCcw, Calendar as CalendarIcon } from 'lucide-react'

type AnalyticsType = 'profile' | 'content' | 'jobs' | 'sales'

interface SeriesPoint {
  date: string
  primary: number
  secondary?: number
}

interface AnalyticsPayload {
  total: number
  comparisonTotal: number
  change: number
  secondaryTotal?: number
  comparisonSecondaryTotal?: number
  secondaryChange?: number
  series: SeriesPoint[]
  topItems: Array<{ label: string; value: number }>
}

interface AnalyticsDashboardProps {
  type: AnalyticsType
}

const presets = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
]

export function AnalyticsDashboard({ type }: AnalyticsDashboardProps) {
  const [data, setData] = useState<AnalyticsPayload | null>(null)
  const [from, setFrom] = useState<string>(() => new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10))
  const [to, setTo] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const title =
    type === 'profile'
      ? 'Profile Analytics'
      : type === 'content'
      ? 'Content Analytics'
      : type === 'jobs'
      ? 'Job Analytics'
      : 'Sales Analytics'

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/analytics/overview?type=${type}&from=${from}&to=${to}`)
      if (!res.ok) throw new Error('Failed to load analytics')
      const json = await res.json()
      setData(json.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, from, to])

  const handlePreset = (days: number) => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - (days - 1))
    setFrom(start.toISOString().slice(0, 10))
    setTo(end.toISOString().slice(0, 10))
  }

  const handleExport = async (format: 'csv' | 'pdf') => {
    const res = await fetch(`/api/analytics/export?type=${type}&from=${from}&to=${to}&format=${format}`)
    const blob = await res.blob()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `analytics-${type}.${format}`
    link.click()
    window.URL.revokeObjectURL(url)
  }

  const chartData = useMemo(() => {
    if (!data) return []
    return data.series.map(point => ({
      name: point.date,
      primary: point.primary,
      secondary: point.secondary,
    }))
  }, [data])

  const primaryLabel =
    type === 'content' ? 'Views' : type === 'sales' ? 'Leads' : type === 'jobs' ? 'Views' : 'Views'
  const secondaryLabel =
    type === 'content'
      ? 'Engagements'
      : type === 'sales'
      ? 'Activities'
      : type === 'jobs'
      ? 'Applications'
      : 'Unique viewers'

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500">Custom date range with CSV/PDF export</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <CalendarIcon className="h-4 w-4 text-gray-500" />
            <input
              type="date"
              value={from}
              onChange={e => setFrom(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-sm"
            />
            <span className="text-gray-400">—</span>
            <input
              type="date"
              value={to}
              onChange={e => setTo(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-sm"
            />
          </div>
          <div className="flex items-center gap-1">
            {presets.map(preset => (
              <button
                key={preset.label}
                onClick={() => handlePreset(preset.days)}
                className={`px-2 py-1 text-sm rounded border ${
                  preset.label === '7d' && from === new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
                    ? 'border-blue-600 text-blue-600'
                    : 'border-gray-200 text-gray-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
          >
            <RefreshCcw className="h-4 w-4" /> Refresh
          </button>
          {loading && <span className="text-sm text-gray-500">Loading...</span>}
          <div className="flex gap-2">
            <button
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
            >
              <Download className="h-4 w-4" /> CSV
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50"
            >
              <Download className="h-4 w-4" /> PDF
            </button>
          </div>
        </div>
      </div>

      {error && <div className="text-red-600 mb-4 text-sm">{error}</div>}

      {/* Stats Grid */}
      {data ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Total {primaryLabel.toLowerCase()}</span>
              <span className="text-sm text-gray-500">vs prev</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-2xl font-bold text-gray-900">{data.total}</span>
              <span className={`text-sm font-semibold ${data.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {data.change.toFixed(1)}%
              </span>
            </div>
          </div>

          {data.secondaryTotal !== undefined && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">{secondaryLabel}</span>
                <span className="text-sm text-gray-500">vs prev</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-gray-900">{data.secondaryTotal}</span>
                <span
                  className={`text-sm font-semibold ${
                    (data.secondaryChange ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {(data.secondaryChange ?? 0).toFixed(1)}%
                </span>
              </div>
            </div>
          )}

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Top item</span>
              <span className="text-sm text-gray-500">ranked</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-2xl font-bold text-gray-900">
                {data.topItems[0]?.label || '—'}
              </span>
              <span className="text-sm text-gray-600">{data.topItems[0]?.value ?? '—'}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-sm text-gray-500">Loading metrics...</div>
      )}

      {/* Charts */}
      <div className="border-t border-gray-200 pt-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          {type === 'content'
            ? 'Views vs Engagements'
            : type === 'jobs'
            ? 'Views vs Applications'
            : type === 'sales'
            ? 'Leads vs Activities'
            : 'Views vs Unique'}
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-gray-50 rounded-lg p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} />
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8 }} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="primary"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                  name={primaryLabel}
                />
                <Line
                  type="monotone"
                  dataKey="secondary"
                  stroke="#22c55e"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 6 }}
                  name={secondaryLabel}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="h-64 bg-gray-50 rounded-lg p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} />
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="primary" fill="#2563eb" radius={[6, 6, 0, 0]} name={primaryLabel} />
                <Bar dataKey="secondary" fill="#22c55e" radius={[6, 6, 0, 0]} name={secondaryLabel} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Items */}
      <div className="border-t border-gray-200 mt-6 pt-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          {type === 'profile'
            ? 'Top viewers'
            : type === 'content'
            ? 'Top posts'
            : type === 'jobs'
            ? 'Top jobs'
            : 'Top leads'}
        </h3>
        <div className="space-y-3">
          {(data?.topItems || []).slice(0, 5).map((item, idx) => (
            <div key={item.label} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-gray-400">#{idx + 1}</span>
                <span className="text-sm text-gray-900">{item.label}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">{item.value}</span>
              </div>
            </div>
          ))}
          {!data?.topItems?.length && <p className="text-sm text-gray-500">No data in this range.</p>}
        </div>
      </div>
    </div>
  )
}
