'use client'

import { useEffect, useState } from 'react'
import { Check, Link2, Settings } from 'lucide-react'

interface CRMIntegration {
  id: string
  name: string
  logo: string
  description: string
  connected: boolean
  features: string[]
}

const crms: CRMIntegration[] = [
  {
    id: 'salesforce',
    name: 'Salesforce',
    logo: '☁️',
    description: 'Sync contacts and leads with Salesforce CRM',
    connected: false,
    features: [
      'Automatic contact sync',
      'Lead tracking',
      'Opportunity management',
      'Activity logging',
    ],
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    logo: '🟠',
    description: 'Connect with HubSpot for marketing and sales',
    connected: false,
    features: ['Contact sync', 'Email tracking', 'Deal pipeline', 'Reporting'],
  },
  {
    id: 'pipedrive',
    name: 'Pipedrive',
    logo: '🔴',
    description: 'Integrate Pipedrive for sales pipeline management',
    connected: false,
    features: ['Pipeline sync', 'Activity tracking', 'Contact management', 'Workflows'],
  },
]

export function CRMIntegrations() {
  const [integrations, setIntegrations] = useState(crms)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [syncing, setSyncing] = useState<string | null>(null)

  useEffect(() => {
    const loadConnectedIntegrations = async () => {
      try {
        const response = await fetch('/api/crm/connect')
        if (!response.ok) return

        const data = await response.json()
        const connectedProviders = new Set<string>(
          (data.integrations || [])
            .filter((integration: { isActive: boolean; provider: string }) => integration.isActive)
            .map((integration: { isActive: boolean; provider: string }) => integration.provider)
        )

        setIntegrations((prev) =>
          prev.map((crm) => ({
            ...crm,
            connected: connectedProviders.has(crm.id),
          }))
        )
      } catch (error) {
        console.error('Failed to load CRM integrations:', error)
      }
    }

    void loadConnectedIntegrations()
  }, [])

  const handleConnect = async (crmId: string) => {
    setConnecting(crmId)

    try {
      const response = await fetch(`/api/sales/integrations/crm/${crmId}/connect`, {
        method: 'POST',
      })

      if (response.ok) {
        const data = await response.json()

        if (data.authUrl) {
          window.location.href = data.authUrl
        } else {
          setIntegrations(
            integrations.map((crm) =>
              crm.id === crmId ? { ...crm, connected: true } : crm
            )
          )
        }
      }
    } catch (error) {
      console.error('Failed to connect CRM:', error)
    } finally {
      setConnecting(null)
    }
  }

  const handleDisconnect = async (crmId: string) => {
    try {
      await fetch(`/api/crm/connect?provider=${crmId}`, {
        method: 'DELETE',
      })

      setIntegrations(
        integrations.map((crm) => (crm.id === crmId ? { ...crm, connected: false } : crm))
      )
    } catch (error) {
      console.error('Failed to disconnect CRM:', error)
    }
  }

  const handleSync = async (crmId: string) => {
    setSyncing(crmId)

    try {
      const response = await fetch(`/api/sales/integrations/crm/${crmId}/sync`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error('Failed to start CRM sync')
      }

      alert('CRM sync started successfully. It may take a few minutes to complete.')
    } catch (error) {
      console.error('Failed to sync CRM:', error)
      alert('Failed to start CRM sync. Please try again.')
    } finally {
      setSyncing(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">CRM Integrations</h1>
        <p className="text-gray-600">
          Connect your favorite CRM tools to sync contacts and streamline your workflow
        </p>
      </div>

      <div className="space-y-4">
        {integrations.map((crm) => (
          <div
            key={crm.id}
            className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                <div className="text-4xl">{crm.logo}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-semibold text-gray-900">{crm.name}</h3>
                    {crm.connected && (
                      <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        Connected
                      </span>
                    )}
                  </div>
                  <p className="text-gray-600 mb-4">{crm.description}</p>

                  <div className="grid grid-cols-2 gap-2">
                    {crm.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm text-gray-700">
                        <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {crm.connected ? (
                  <>
                    <button
                      onClick={() => handleSync(crm.id)}
                      disabled={syncing === crm.id}
                      className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      {syncing === crm.id ? 'Syncing...' : 'Settings'}
                    </button>
                    <button
                      onClick={() => handleDisconnect(crm.id)}
                      className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50"
                    >
                      Disconnect
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleConnect(crm.id)}
                    disabled={connecting === crm.id}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    <Link2 className="w-4 h-4" />
                    {connecting === crm.id ? 'Connecting...' : 'Connect'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">💡 Integration Benefits</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Automatically sync MXLinkin contacts to your CRM</li>
          <li>• Track interactions and engagement in one place</li>
          <li>• Update deal stages based on MXLinkin activity</li>
          <li>• Get insights on your network's CRM data</li>
        </ul>
      </div>
    </div>
  )
}
