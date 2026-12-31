'use client';

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react';
import { Link, CheckCircle, XCircle, Settings } from 'lucide-react';

export default function CrmSettingsPage() {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>('');

  useEffect(() => {
    fetchIntegrations();
    fetchSyncLogs();
  }, []);

  async function fetchIntegrations() {
    try {
      const res = await fetch('/api/crm/connect');
      if (!res.ok) throw new Error('Failed to fetch integrations');

      const data = await res.json();
      setIntegrations(data.integrations || []);
    } catch (error) {
      console.error('Error fetching integrations:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchSyncLogs() {
    try {
      const res = await fetch('/api/crm/sync');
      if (!res.ok) throw new Error('Failed to fetch sync logs');

      const data = await res.json();
      setSyncLogs(data.syncLogs || []);
    } catch (error) {
      console.error('Error fetching sync logs:', error);
    }
  }

  async function connectCrm(provider: string, apiKey: string) {
    try {
      const res = await fetch('/api/crm/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          credentials: { apiKey }
        })
      });

      if (!res.ok) throw new Error('Failed to connect CRM');

      setShowConnectModal(false);
      fetchIntegrations();
    } catch (error) {
      console.error('Error connecting CRM:', error);
    }
  }

  async function disconnectCrm(provider: string) {
    try {
      const res = await fetch(`/api/crm/connect?provider=${provider}`, {
        method: 'DELETE'
      });

      if (!res.ok) throw new Error('Failed to disconnect CRM');

      fetchIntegrations();
    } catch (error) {
      console.error('Error disconnecting CRM:', error);
    }
  }

  const crmProviders = [
    {
      id: 'salesforce',
      name: 'Salesforce',
      description: 'Sync leads to Salesforce CRM',
      logo: '☁️'
    },
    {
      id: 'hubspot',
      name: 'HubSpot',
      description: 'Sync leads to HubSpot CRM',
      logo: '🟠'
    }
  ];

  return (
    <>
    <div className="min-h-screen bg-[#f3f2ef]">
        <div className="max-w-[1128px] mx-auto px-6 py-6">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-900 mb-1">
              CRM Integration Settings
            </h1>
            <p className="text-gray-600 text-sm">
              Connect and sync your leads with external CRM systems
            </p>
          </div>

          {/* Available CRM Providers */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Available Integrations
            </h2>
            <div className="grid gap-4">
              {crmProviders.map((provider) => {
                const connected = integrations.find(
                  (i) => i.provider === provider.id && i.isActive
                );

                return (
                  <div
                    key={provider.id}
                    className="bg-white rounded border border-gray-200 p-6 hover:shadow-sm transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-4xl">{provider.logo}</div>
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">
                            {provider.name}
                          </h3>
                          <p className="text-slate-600">{provider.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {connected ? (
                          <>
                            <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                              <CheckCircle className="w-4 h-4" />
                              Connected
                            </div>
                            <button
                              onClick={() => disconnectCrm(provider.id)}
                              className="px-4 py-2 bg-red-50 text-red-700 rounded-full hover:bg-red-100 transition-colors text-sm font-semibold"
                            >
                              Disconnect
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedProvider(provider.id);
                              setShowConnectModal(true);
                            }}
                            className="px-5 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors font-semibold text-sm flex items-center gap-2"
                          >
                            <Link className="w-4 h-4" />
                            Connect
                          </button>
                        )}
                      </div>
                    </div>

                    {connected && (
                      <div className="mt-4 pt-4 border-t border-slate-200">
                        <p className="text-sm text-slate-600">
                          <strong>Connected:</strong>{' '} {new Date(connected.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sync Logs */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Recent Sync Activity
            </h2>
            {syncLogs.length === 0 ? (
              <div className="bg-white rounded border border-gray-200 p-12 text-center">
                <Settings className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600">No sync activity yet</p>
              </div>
            ) : (
              <div className="bg-white rounded border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-700 uppercase">
                        Provider
                      </th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-700 uppercase">
                        Direction
                      </th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-700 uppercase">
                        Status
                      </th>
                      <th className="text-left px-6 py-3 text-xs font-semibold text-slate-700 uppercase">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {syncLogs.slice(0, 10).map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 text-sm font-medium text-slate-900 capitalize">
                          {log.provider}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 capitalize">
                          {log.direction}
                        </td>
                        <td className="px-6 py-4">
                          {log.status === 'synced' ? (
                            <span className="flex items-center gap-1 text-green-700 text-sm">
                              <CheckCircle className="w-4 h-4" />
                              Synced
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-red-700 text-sm">
                              <XCircle className="w-4 h-4" />
                              Failed
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Connect Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">
              Connect {selectedProvider === 'salesforce' ? 'Salesforce' : 'HubSpot'}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const apiKey = formData.get('apiKey') as string;
                connectCrm(selectedProvider, apiKey);
              }}
            >
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  API Key *
                </label>
                <input
                  type="password"
                  name="apiKey"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your API key"
                  required
                />
                <p className="mt-2 text-xs text-slate-500">
                  You can find your API key in your{' '}
                  {selectedProvider === 'salesforce' ? 'Salesforce' : 'HubSpot'} account settings
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowConnectModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Connect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}