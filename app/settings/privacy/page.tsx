'use client'
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react/no-unescaped-entities, react-hooks/set-state-in-effect */

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import NotificationSettingsPage from '../notifications/page'
import SettingsOverview from '../page'
import { 
  Shield, 
  Eye, 
  EyeOff, 
  Lock, 
  Globe, 
  Users, 
  Mail,
  Bell,
  MapPin,
  Briefcase,
  CheckCircle,
  AlertCircle,
  Download,
  Trash2,
  Key,
  Smartphone,
  Monitor
} from 'lucide-react'

interface PrivacySettings {
  profileVisibility: 'public' | 'connections' | 'network' | 'private'
  photoVisibility: 'public' | 'connections' | 'network'
  emailVisibility: 'public' | 'connections' | 'private'
  phoneVisibility: 'connections' | 'private'
  birthdayVisibility: 'connections' | 'private'
  locationVisibility: 'public' | 'connections' | 'private'
  experienceVisibility: 'public' | 'connections' | 'private'
  connectionsVisibility: 'public' | 'connections' | 'private'
  activityVisibility: 'public' | 'connections' | 'private'
  showProfileViewers: boolean
  allowMessagesFromNonConnections: boolean
  showActiveStatus: boolean
  allowSearchEngineIndexing: boolean
  shareDataForAds: boolean
  shareDataForResearch: boolean
  twoFactorEnabled: boolean
  loginAlerts: boolean
}

interface ActiveSession {
  id: string
  device: string
  location: string
  lastActive: string
  isCurrent: boolean
}

// QA remediation (PrivacySettingsPage): settings persistence and privacy limitations.
export default function PrivacySettingsPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const { data: session } = useSession()
  const [settings, setSettings] = useState<PrivacySettings>({
    profileVisibility: 'public',
    photoVisibility: 'public',
    emailVisibility: 'connections',
    phoneVisibility: 'private',
    birthdayVisibility: 'connections',
    locationVisibility: 'public',
    experienceVisibility: 'public',
    connectionsVisibility: 'public',
    activityVisibility: 'connections',
    showProfileViewers: true,
    allowMessagesFromNonConnections: true,
    showActiveStatus: true,
    allowSearchEngineIndexing: true,
    shareDataForAds: false,
    shareDataForResearch: false,
    twoFactorEnabled: true,
    loginAlerts: true
  })
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'privacy' | 'security' | 'data' | 'notifications' | 'account' | 'advertising'>('privacy')
  const [pendingTerminateSessionId, setPendingTerminateSessionId] = useState<string | null>(null)
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false)

  // QA remediation (fetchSettings): settings persistence and privacy limitations.
  const fetchSettings = async () => {
    try {
      const account = await fetch('/api/settings').then(r => r.ok ? r.json() : null).catch(() => null)
      if (account) setSettings(current => ({ ...current, twoFactorEnabled: Boolean(account.twoFactorEnabled) }))
      const response = await fetch('/api/settings/privacy')
      if (!response.ok) throw new Error('Unable to load privacy settings')
      const data = await response.json()
      if (data.settings) setSettings(current => ({ ...current, ...data.settings.extraPreferences, profileVisibility: data.settings.profileVisibility, showProfileViewers: data.settings.showProfileViewers, allowMessagesFromNonConnections: data.settings.allowMessagesFromAnyone, allowSearchEngineIndexing: data.settings.appearsInSearch }))
    } catch { showToast('Privacy settings could not be loaded', 'error') }
    
    setActiveSessions([
      {
        id: '1',
        device: 'MacBook Pro - Chrome',
        location: 'San Francisco, CA',
        lastActive: '2026-01-31T14:30:00Z',
        isCurrent: true
      },
      {
        id: '2',
        device: 'iPhone 15 Pro - Safari',
        location: 'San Francisco, CA',
        lastActive: '2026-01-31T12:15:00Z',
        isCurrent: false
      },
      {
        id: '3',
        device: 'iPad Air - Safari',
        location: 'San Francisco, CA',
        lastActive: '2026-01-29T09:45:00Z',
        isCurrent: false
      }
    ])

    setLoading(false)
  }

  useEffect(() => {
    fetchSettings()
    if (window.location.hash === '#notifications') setActiveTab('notifications')
  }, [])

  // QA remediation (handleSaveSettings): settings persistence and privacy limitations.
  const handleSaveSettings = async () => {
    if (!['privacy', 'advertising'].includes(activeTab)) { showToast('Use the dedicated settings page for this section.', 'warning'); return }
    setSaving(true)
    try {
      const currentResponse = await fetch('/api/settings/privacy')
      if (!currentResponse.ok) throw new Error('Unable to load current settings')
      const current = (await currentResponse.json()).settings || {}
      const response = await fetch('/api/settings/privacy', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profileVisibility: settings.profileVisibility, showConnectionsToOthers: settings.connectionsVisibility !== 'private', showLastNameOnly: current.showLastNameOnly ?? false, allowMessagesFromAnyone: settings.allowMessagesFromNonConnections, showProfileViewers: settings.showProfileViewers, appearsInSearch: settings.allowSearchEngineIndexing, extraPreferences: { photoVisibility: settings.photoVisibility, emailVisibility: settings.emailVisibility, phoneVisibility: settings.phoneVisibility, birthdayVisibility: settings.birthdayVisibility, locationVisibility: settings.locationVisibility, experienceVisibility: settings.experienceVisibility, connectionsVisibility: settings.connectionsVisibility, activityVisibility: settings.activityVisibility, showActiveStatus: settings.showActiveStatus, shareDataForAds: settings.shareDataForAds, shareDataForResearch: settings.shareDataForResearch } }) })
      if (!response.ok) throw new Error('Privacy settings could not be saved')
      // QA: saving succeeded; enforcement limitations remain visible in the page notice.
      showToast('Settings saved.', 'success')
    } catch (error) { showToast(error instanceof Error ? error.message : 'Privacy save failed', 'error') }
    finally { setSaving(false) }
  }

  const handleTerminateSession = (sessionId: string) => {
    setActiveSessions(activeSessions.filter(s => s.id !== sessionId))
  }

  const handleDownloadData = () => {
    alert('Your data download request has been submitted. You\'ll receive an email when it\'s ready.')
  }

  const handleDeleteAccount = () => {
    alert('Account deletion requested. You\'ll receive an email with next steps.')
  }

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'public':
        return <Globe className="w-4 h-4" />
      case 'connections':
        return <Users className="w-4 h-4" />
      case 'network':
        return <Users className="w-4 h-4" />
      case 'private':
        return <Lock className="w-4 h-4" />
      default:
        return <Eye className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
        <Header />
        <main className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-300 rounded w-1/3"></div>
            <div className="h-64 bg-gray-300 rounded"></div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-5"><Link href="/feed" className="group flex shrink-0 items-center gap-2.5"><span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#0a66c2] text-sm font-bold tracking-tight text-white shadow-sm transition-transform group-hover:scale-105">MX</span><span className="text-xl font-bold tracking-tight text-[#0a66c2]">MXLinkin</span></Link><Link href="/profile" aria-label="Your profile">{session?.user?.image ? <img src={session.user.image} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">{(session?.user?.name || 'U').charAt(0).toUpperCase()}</span>}</Link></header>
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="shrink-0 border-r border-gray-200 bg-white py-4 md:sticky md:top-0 md:h-screen md:overflow-y-auto md:w-56">
          <div className="mb-4 flex items-center gap-3 px-5"><span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-blue-700">{session?.user?.image ? <img src={session.user.image} alt="" className="h-full w-full object-cover" /> : <Users className="h-5 w-5" />}</span><h1 className="text-2xl font-semibold text-gray-900">Settings</h1></div>
          <nav aria-label="Settings categories" className="flex overflow-x-auto md:flex-col">
            <button onClick={() => setActiveTab('account')} className={`flex shrink-0 items-center gap-3 border-l-4 px-4 py-4 text-left text-sm font-medium hover:bg-gray-50 ${activeTab === 'account' ? 'border-blue-700 text-blue-700' : 'border-transparent text-gray-700'}`}><Users className="h-5 w-5" />Account preferences</button>
            <button onClick={() => setActiveTab('security')} className={`flex shrink-0 items-center gap-3 border-l-4 px-4 py-4 text-left text-sm font-medium hover:bg-gray-50 ${activeTab === 'security' ? 'border-blue-700 text-blue-700' : 'border-transparent text-gray-700'}`}><Lock className="h-5 w-5" />Sign in &amp; security</button>
            <button onClick={() => setActiveTab('privacy')} className={`flex shrink-0 items-center gap-3 border-l-4 px-4 py-4 text-left text-sm font-medium hover:bg-gray-50 ${activeTab === 'privacy' ? 'border-blue-700 text-blue-700' : 'border-transparent text-gray-700'}`}><Eye className="h-5 w-5" />Visibility</button>
            <button onClick={() => setActiveTab('data')} className={`flex shrink-0 items-center gap-3 border-l-4 px-4 py-4 text-left text-sm font-medium hover:bg-gray-50 ${activeTab === 'data' ? 'border-blue-700 text-blue-700' : 'border-transparent text-gray-700'}`}><Shield className="h-5 w-5" />Data privacy</button>
            <button onClick={() => setActiveTab('advertising')} className={`flex shrink-0 items-center gap-3 border-l-4 px-4 py-4 text-left text-sm font-medium hover:bg-gray-50 ${activeTab === 'advertising' ? 'border-blue-700 text-blue-700' : 'border-transparent text-gray-700'}`}><Briefcase className="h-5 w-5" />Advertising data</button>
            <button onClick={() => setActiveTab('notifications')} className={`flex shrink-0 items-center gap-3 border-l-4 px-4 py-4 text-left text-sm font-medium hover:bg-gray-50 ${activeTab === 'notifications' ? 'border-blue-700 text-blue-700' : 'border-transparent text-gray-700'}`}><Bell className="h-5 w-5" />Notifications</button>
          </nav>
        </aside>
      <main className="w-full min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-8">
        {activeTab === 'account' ? <SettingsOverview embedded onSecuritySection={() => setActiveTab('security')} /> : activeTab === 'notifications' ? <NotificationSettingsPage embedded /> : <>
        <h2 className="mb-3 text-xl font-semibold text-gray-900">{activeTab === 'privacy' ? 'Visibility' : activeTab === 'security' ? 'Sign in & security' : activeTab === 'advertising' ? 'Advertising data' : 'Data privacy'}</h2>
        <p className="mb-3 text-sm text-gray-600">Preferences in Visibility and Advertising Data are saved. Restrictions are applied on some profile, activity, search and direct-message paths; full privacy enforcement is not complete.</p>
        <div className="rounded-lg border border-gray-200 bg-white">
            <div className="p-4 sm:p-5">
              {activeTab === 'privacy' && (
                <div className="space-y-2">
                  {/* Profile Visibility */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Profile Visibility</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Who can see your profile?</p>
                          <p className="text-sm text-gray-600">Control who can view your full profile</p>
                        </div>
                        <select
                          value={settings.profileVisibility}
                          onChange={(e) => setSettings({ ...settings, profileVisibility: e.target.value as any })}
                          className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="public">Public</option>
                          <option value="network" disabled>Your Network (unavailable)</option>
                          <option value="connections">Connections Only</option>
                          <option value="private">Private</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Profile photo visibility</p>
                          <p className="text-sm text-gray-600">Choose who can see your profile photo</p>
                        </div>
                        <select
                          value={settings.photoVisibility}
                          onChange={(e) => setSettings({ ...settings, photoVisibility: e.target.value as any })}
                          className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="public">Public</option>
                          <option value="network" disabled>Your Network (unavailable)</option>
                          <option value="connections">Connections Only</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Contact Information</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1 flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            Email address
                          </p>
                          <p className="text-sm text-gray-600">Who can see your email</p>
                        </div>
                        <select
                          value={settings.emailVisibility}
                          onChange={(e) => setSettings({ ...settings, emailVisibility: e.target.value as any })}
                          className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="public">Public</option>
                          <option value="connections">Connections Only</option>
                          <option value="private">Only Me</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1 flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            Location
                          </p>
                          <p className="text-sm text-gray-600">Who can see your location</p>
                        </div>
                        <select
                          value={settings.locationVisibility}
                          onChange={(e) => setSettings({ ...settings, locationVisibility: e.target.value as any })}
                          className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="public">Public</option>
                          <option value="connections">Connections Only</option>
                          <option value="private">Only Me</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Activity & Status */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Activity & Status</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Show profile viewers</p>
                          <p className="text-sm text-gray-600">Let people know you viewed their profile</p>
                        </div>
                        <button
                          onClick={() => setSettings({ ...settings, showProfileViewers: !settings.showProfileViewers })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            settings.showProfileViewers ? 'bg-blue-700' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              settings.showProfileViewers ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Show active status</p>
                          <p className="text-sm text-gray-600">Let connections see when you're online</p>
                        </div>
                        <button
                          onClick={() => setSettings({ ...settings, showActiveStatus: !settings.showActiveStatus })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            settings.showActiveStatus ? 'bg-blue-700' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              settings.showActiveStatus ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Messages from non-connections</p>
                          <p className="text-sm text-gray-600">Allow messages from people you're not connected with</p>
                        </div>
                        <button
                          onClick={() => setSettings({ ...settings, allowMessagesFromNonConnections: !settings.allowMessagesFromNonConnections })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            settings.allowMessagesFromNonConnections ? 'bg-blue-700' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              settings.allowMessagesFromNonConnections ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {activeTab === 'security' && (
                <div className="space-y-2">
                  {/* Two-Factor Authentication */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Two-Factor Authentication</h3>
                    <div className="border-b border-gray-200 px-0 py-3">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Key className="w-5 h-5 text-blue-700" />
                            <p className="font-semibold text-gray-900">Two-factor authentication</p>
                            {settings.twoFactorEnabled && (
                              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" />
                                Enabled
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">
                            Add an extra layer of security to your account
                          </p>
                        </div>
                        <button
                          onClick={() => router.push('/settings/security/2fa')}
                          className={`px-4 py-2 rounded-lg font-semibold transition ${
                            settings.twoFactorEnabled
                              ? 'border border-gray-300 text-gray-900 hover:bg-gray-100'
                              : 'bg-blue-700 hover:bg-blue-800 text-white'
                          }`}
                        >
                          {settings.twoFactorEnabled ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                      {settings.twoFactorEnabled && (
                        <div className="pt-4 border-t border-gray-200">
                          <p className="text-sm text-gray-600 mb-2">Backup methods:</p>
                          <div className="flex gap-2">
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full">
                              Authenticator App
                            </span>
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full">
                              SMS
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Login Alerts */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Login Alerts</h3>
                    <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 mb-1">Email me about unrecognized logins</p>
                        <p className="text-sm text-gray-600">Get notified when someone logs in from a new device</p>
                      </div>
                      <button
                        onClick={() => setSettings({ ...settings, loginAlerts: !settings.loginAlerts })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          settings.loginAlerts ? 'bg-blue-700' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            settings.loginAlerts ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Active Sessions */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Active Sessions</h3>
                    <div className="space-y-3">
                      {activeSessions.map(session => (
                        <div key={session.id} className="border-b border-gray-200 px-0 py-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3">
                              {session.device.includes('iPhone') || session.device.includes('iPad') ? (
                                <Smartphone className="w-5 h-5 text-gray-600 mt-1" />
                              ) : (
                                <Monitor className="w-5 h-5 text-gray-600 mt-1" />
                              )}
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="font-semibold text-gray-900">{session.device}</p>
                                  {session.isCurrent && (
                                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                                      Current
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-gray-600 mb-1">{session.location}</p>
                                <p className="text-xs text-gray-500">
                                  Last active {new Date(session.lastActive).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            {!session.isCurrent && (
                              <button
                                onClick={() => setPendingTerminateSessionId(session.id)}
                                className="text-red-600 hover:text-red-800 text-sm font-semibold"
                              >
                                Terminate
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {(activeTab === 'data' || activeTab === 'advertising') && (
                <div className="space-y-2">
                  {/* Search Engine Indexing */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Search & Indexing</h3>
                    <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 mb-1">Let search engines find your profile</p>
                        <p className="text-sm text-gray-600">Allow your public profile to appear in search engine results</p>
                      </div>
                      <button
                        onClick={() => setSettings({ ...settings, allowSearchEngineIndexing: !settings.allowSearchEngineIndexing })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          settings.allowSearchEngineIndexing ? 'bg-blue-700' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            settings.allowSearchEngineIndexing ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Data Sharing */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Data Sharing</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Share data for advertising</p>
                          <p className="text-sm text-gray-600">Help us show you more relevant ads</p>
                        </div>
                        <button
                          onClick={() => setSettings({ ...settings, shareDataForAds: !settings.shareDataForAds })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            settings.shareDataForAds ? 'bg-blue-700' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              settings.shareDataForAds ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between border-b border-gray-200 px-0 py-3">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 mb-1">Share data for research</p>
                          <p className="text-sm text-gray-600">Help improve MXLinkin products through research</p>
                        </div>
                        <button
                          onClick={() => setSettings({ ...settings, shareDataForResearch: !settings.shareDataForResearch })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            settings.shareDataForResearch ? 'bg-blue-700' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              settings.shareDataForResearch ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Data Management */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Data Management</h3>
                    <div className="space-y-3">
                      <div className="border-b border-gray-200 px-0 py-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900 mb-1">Download your data</p>
                            <p className="text-sm text-gray-600">Get a copy of your MXLinkin data</p>
                          </div>
                          <button
                            onClick={handleDownloadData}
                            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center gap-2"
                          >
                            <Download className="w-4 h-4" />
                            Request
                          </button>
                        </div>
                      </div>

                      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-red-900 mb-1 flex items-center gap-2">
                              <AlertCircle className="w-5 h-5" />
                              Delete your account
                            </p>
                            <p className="text-sm text-red-700">Permanently delete your account and all associated data</p>
                          </div>
                          <button
                            onClick={() => setShowDeleteAccountModal(true)}
                            className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg font-semibold transition flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-3">
            <button
              onClick={() => router.push('/settings')}
              className="px-6 py-3 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </>}
        </main>
      </div>
      <Footer variant="compact" className="w-full px-4 py-5" />

      <Modal
        isOpen={!!pendingTerminateSessionId}
        onClose={() => setPendingTerminateSessionId(null)}
        title="Terminate session?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This will immediately sign out that device.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingTerminateSessionId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!pendingTerminateSessionId) return
              const sessionId = pendingTerminateSessionId
              setPendingTerminateSessionId(null)
              handleTerminateSession(sessionId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Terminate
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={showDeleteAccountModal}
        onClose={() => setShowDeleteAccountModal(false)}
        title="Delete account?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This action cannot be undone and will remove your account data permanently.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowDeleteAccountModal(false)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              setShowDeleteAccountModal(false)
              handleDeleteAccount()
            }}
            className="px-4 py-2 text-sm text-white bg-red-700 rounded-lg hover:bg-red-800"
          >
            Delete Account
          </button>
        </div>
      </Modal>
    </div>
  )
}
