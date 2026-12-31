"use client"

import { useIntegrations } from '@/app/hooks/useIntegrations'
import { getIntegrationIcon, getIntegrationName, getStatusColor, getStatusLabel } from '@/lib/integrations-utils'
import { Plug, Plus, RefreshCw, Trash2 } from 'lucide-react'

export default function IntegrationsDashboard() {
  const { integrations, stats, loading, disconnectIntegration, syncIntegration } = useIntegrations()

  return (
    <div className="space-y-6">,
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <div className="text-sm text-gray-600">Total Integrations</div>
          <div className="text-3xl font-bold text-gray-900">{stats.totalIntegrations}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-green-500">
          <div className="text-sm text-gray-600">Active</div>
          <div className="text-3xl font-bold text-green-600">{stats.activeIntegrations}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-red-500">
          <div className="text-sm text-gray-600">Errors</div>
          <div className="text-3xl font-bold text-red-600">{stats.errorIntegrations}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
          <div className="text-sm text-gray-600">Success Rate</div>
          <div className="text-3xl font-bold text-purple-600">{stats.successRate}%</div>
        </div>
      </div>

      {/* Integrations List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Plug className="w-5 h-5" />
            Connected Services
          </h2>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Integration
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Service</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Last Sync</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">,
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                    Loading integrations...
                  </td>
                </tr>
              ) : integrations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                    No integrations connected
                  </td>
                </tr>
              ) : (
                integrations.map((integration) => (
                  <tr key={integration.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getIntegrationIcon(integration.type as any)}</span>
                        <div>
                          <p className="font-semibold text-gray-900">{getIntegrationName(integration.type as any)}</p>
                          <p className="text-xs text-gray-500">{integration.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white bg-${getStatusColor(integration.status)}-600`}>,
                        {getStatusLabel(integration.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">,
                      {integration.lastSyncAt ? new Date(integration.lastSyncAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-6 py-4 text-sm space-x-2">
                      <button
                        onClick={() => syncIntegration(integration.id)}
                        className="px-3 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 inline-flex items-center gap-1"
                        title="Sync now"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => disconnectIntegration(integration.id)}
                        className="px-3 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 inline-flex items-center gap-1"
                        title="Disconnect"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
