'use client'

export const dynamic = 'force-dynamic'

import { useState, useRef, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useToast } from '@/components/ui/Toast'
import { Settings, User, Lock, Bell, Globe, Download, Shield, Wifi, Star, ChevronLeft, ChevronRight } from 'lucide-react'
import { PWASettings } from '@/components/PWASettings'
import { PremiumSettings } from '@/components/PremiumSettings'
import NotificationPreferences from '@/app/components/NotificationPreferences'

export default function SettingsPage({ embedded = false, onSecuritySection }: { embedded?: boolean; onSecuritySection?: (section: 'security' | 'two-factor') => void } = {}) {
  const { data: session, update: updateSession } = useSession()
  const { showToast } = useToast()
  const [profileLoaded, setProfileLoaded] = useState(false)
  const [savingAccount, setSavingAccount] = useState(false)
  const [accountMessage, setAccountMessage] = useState('')
  const [activeTab, setActiveTab] = useState<'account' | 'privacy' | 'notifications' | 'preferences' | 'data' | 'pwa' | 'premium'>('account')

  const tabsContainerRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollButtons = useCallback(() => {
    const container = tabsContainerRef.current
    if (!container) return

    const { scrollLeft, scrollWidth, clientWidth } = container
    setCanScrollLeft(scrollLeft > 2)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2)
  }, [])

  useEffect(() => {
    updateScrollButtons()

    const container = tabsContainerRef.current
    if (!container) return

    window.addEventListener('resize', updateScrollButtons)

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateScrollButtons()
      })
      resizeObserver.observe(container)
    }

    return () => {
      window.removeEventListener('resize', updateScrollButtons)
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
    }
  }, [updateScrollButtons])

  const scrollTabs = (direction: 'left' | 'right') => {
    const container = tabsContainerRef.current
    if (!container) return

    const scrollAmount = 240
    container.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    })
  }

  // Account settings state
  const [accountData, setAccountData] = useState({
    name: '',
    email: '',
    headline: '',
    location: ''
  })

  useEffect(() => {
    if (!session?.user?.id) return
    const controller = new AbortController()
    setProfileLoaded(false)
    fetch(`/api/profile/${session.user.id}`, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Profile load failed')
      return response.json()
    }).then(data => setAccountData({ name: data.user?.name || '', email: session.user?.email || '', headline: data.profile?.headline || '', location: data.profile?.location || '' })).then(() => setProfileLoaded(true)).catch(error => { if (!controller.signal.aborted) { console.error(error); setAccountMessage('Profile load nahi ho saka. Page refresh karke dobara try karein.') } })
    return () => controller.abort()
  }, [session?.user?.id, session?.user?.email])

  // Privacy settings state
  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: 'public',
    showConnectionsToOthers: true,
    showLastNameOnly: false,
    allowMessagesFromAnyone: false,
    showProfileViewers: true,
    appearsInSearch: true
  })

  const handleSaveAccount = async () => {
    if (!profileLoaded) return
    if (!accountData.name.trim()) { setAccountMessage('Name is required.'); return }
    setSavingAccount(true)
    setAccountMessage('')
    try {
      const response = await fetch('/api/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: accountData.name.trim(), headline: accountData.headline, location: accountData.location }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Profile save failed')
      await updateSession()
      setAccountMessage('Profile saved successfully.')
      showToast('Profile saved successfully', 'success')
    } catch (error) { const message = error instanceof Error ? error.message : 'Profile save failed'; setAccountMessage(message); showToast(message, 'error') }
    finally { setSavingAccount(false) }
  }

  useEffect(() => {
    if (!session?.user?.id) return
    const controller = new AbortController()
    fetch('/api/settings/privacy', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Privacy settings could not be loaded')
      const data = await response.json()
      if (data.settings) setPrivacySettings(data.settings)
    }).catch(error => { if (!controller.signal.aborted) console.error(error) })
    return () => controller.abort()
  }, [session?.user?.id])

  const [dataAction, setDataAction] = useState<'download' | 'delete' | null>(null)
  const [dataMessage, setDataMessage] = useState('')

  const handleDownloadData = async () => {
    setDataAction('download')
    setDataMessage('')
    try {
      const response = await fetch('/api/gdpr/export')
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || 'Download failed')
      }
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = `mxlinkin-data-export-${new Date().toISOString().slice(0, 10)}.zip`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setDataMessage('Your download has started.')
    } catch (error) {
      setDataMessage(error instanceof Error ? error.message : 'Download failed')
    } finally { setDataAction(null) }
  }

  const handleDeleteDataAccount = async () => {
    if (window.prompt('Account deletion will be scheduled for 30 days from now. Type DELETE to confirm.') !== 'DELETE') return
    setDataAction('delete')
    setDataMessage('')
    try {
      const response = await fetch('/api/settings/account', { method: 'DELETE' })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Account deletion request failed')
      setDataMessage(`Account deletion scheduled for ${new Date(result.scheduledFor).toLocaleDateString()}.`)
    } catch (error) {
      setDataMessage(error instanceof Error ? error.message : 'Account deletion request failed')
    } finally { setDataAction(null) }
  }

  const handleSavePrivacy = () => {
    fetch('/api/settings/privacy', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(privacySettings) }).then(async response => { if (!response.ok) throw new Error('Privacy save failed'); showToast('Preferences saved, but privacy enforcement is not yet available', 'warning') }).catch(() => showToast('Privacy save failed', 'error'))
  }

  return (
    <div className={embedded ? "overflow-x-hidden" : "min-h-screen bg-[#f3f2ef] py-6 overflow-x-hidden"}>
      <div className={embedded ? "w-full" : "max-w-[1128px] mx-auto px-6"}>
        <div className="grid grid-cols-12 gap-6">
          {/* Main Content */}
          <div className={embedded ? "col-span-12" : "col-span-12 lg:col-span-9"}>
            {/* Header Section */}
            <div className="bg-white rounded-lg border border-gray-200 p-4 mb-3">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2 min-w-0">
                  <Settings className="h-5 w-5 text-gray-700 shrink-0" />
                  <h1 className="text-xl font-semibold text-gray-900 truncate">Settings & Privacy</h1>
                </div>


              </div>

              {/* Tabs */}
              <div
                ref={tabsContainerRef}
                onScroll={updateScrollButtons}
                className="flex gap-6 border-b border-gray-200 overflow-x-auto no-scrollbar scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {[
                  { id: 'account', label: 'Account', icon: User },
                  { id: 'privacy', label: 'Privacy', icon: Lock },
                  // { id: 'notifications', label: 'Notifications', icon: Bell },
                  // { id: 'preferences', label: 'Preferences', icon: Globe },
                  { id: 'premium', label: 'Premium', icon: Star },
                  { id: 'data', label: 'Data', icon: Download },
                  // { id: 'pwa', label: 'Offline', icon: Wifi }
                ].map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={(e) => {
                        setActiveTab(tab.id as typeof activeTab)
                        e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
                      }}
                      className={`pb-3 px-1 font-semibold text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
                        activeTab === tab.id
                          ? 'border-gray-900 text-gray-900'
                          : 'border-transparent text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {tab.label}
                    </button>
                  )
                })}
              </div>
              {/* PWA/Offline Tab */} {activeTab === 'pwa' && (
                <PWASettings />
              )} {/* Premium Tab */} {activeTab === 'premium' && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <PremiumSettings />
                </div>
              )}

            </div>

            {/* Tab Content */}
            <div>
              {/* Account Tab */} {activeTab === 'account' && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">Account Information</h2>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={accountData.name}
                        onChange={(e) => setAccountData({ ...accountData, name: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        readOnly
                        value={accountData.email}
                        onChange={(e) => setAccountData({ ...accountData, email: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Headline
                      </label>
                      <input
                        type="text"
                        value={accountData.headline}
                        onChange={(e) => setAccountData({ ...accountData, headline: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={accountData.location}
                        onChange={(e) => setAccountData({ ...accountData, location: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="pt-3 border-t border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Password & Security</h3>
                      <button type="button" onClick={() => onSecuritySection ? onSecuritySection('security') : window.location.assign('/settings/account#security')} className="text-blue-600 hover:text-blue-700 font-semibold mb-4 flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Change Password
                      </button>
                      <button type="button" onClick={() => onSecuritySection ? onSecuritySection('two-factor') : window.location.assign('/settings/account#two-factor')} className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Enable Two-Factor Authentication
                      </button>
                    </div>

                    {accountMessage && <p role="status" className="text-sm text-gray-700">{accountMessage}</p>}
                    <button
                      disabled={!profileLoaded || savingAccount}
                      onClick={handleSaveAccount}
                      className="w-full bg-blue-700 hover:bg-blue-800 text-white px-6 py-2.5 rounded-full font-semibold text-sm"
                    >
                      {savingAccount ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              )} {/* Privacy Tab */} {activeTab === 'privacy' && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">Privacy Settings</h2>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Profile Visibility
                      </label>
                      <select
                        value={privacySettings.profileVisibility}
                        onChange={(e) =>
                          setPrivacySettings({ ...privacySettings, profileVisibility: e.target.value })
                        }
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                      >
                        <option value="public">Public</option>
                        <option value="connections">Connections only</option>
                        <option value="private">Private</option>
                      </select>
                    </div>

                    <div className="space-y-4">
                      <label className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-gray-900">Show connections to others</div>
                          <div className="text-sm text-gray-600">Let others see who you&apos;re connected with</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={privacySettings.showConnectionsToOthers}
                          onChange={(e) =>
                            setPrivacySettings({
                              ...privacySettings,
                              showConnectionsToOthers: e.target.checked
                            })
                          }
                          className="h-5 w-5 text-blue-600"
                        />
                      </label>

                      <label className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-gray-900">Show last name only</div>
                          <div className="text-sm text-gray-600">Display only your first name and last initial</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={privacySettings.showLastNameOnly}
                          onChange={(e) =>
                            setPrivacySettings({ ...privacySettings, showLastNameOnly: e.target.checked })
                          }
                          className="h-5 w-5 text-blue-600"
                        />
                      </label>

                      <label className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-gray-900">Allow messages from anyone</div>
                          <div className="text-sm text-gray-600">Receive messages from people you&apos;re not connected with</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={privacySettings.allowMessagesFromAnyone}
                          onChange={(e) =>
                            setPrivacySettings({
                              ...privacySettings,
                              allowMessagesFromAnyone: e.target.checked
                            })
                          }
                          className="h-5 w-5 text-blue-600"
                        />
                      </label>

                      <label className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-gray-900">Show profile viewers</div>
                          <div className="text-sm text-gray-600">See who viewed your profile</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={privacySettings.showProfileViewers}
                          onChange={(e) =>
                            setPrivacySettings({ ...privacySettings, showProfileViewers: e.target.checked })
                          }
                          className="h-5 w-5 text-blue-600"
                        />
                      </label>

                      <label className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-gray-900">Appear in search results</div>
                          <div className="text-sm text-gray-600">Allow your profile to be found in search engines</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={privacySettings.appearsInSearch}
                          onChange={(e) =>
                            setPrivacySettings({ ...privacySettings, appearsInSearch: e.target.checked })
                          }
                          className="h-5 w-5 text-blue-600"
                        />
                      </label>
                    </div>

                    <button
                      onClick={handleSavePrivacy}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              )} {/* Notifications Tab */} {activeTab === 'notifications' && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">Notification Preferences</h2>
                  <div className="max-w-lg">
                    <NotificationPreferences />
                  </div>
                </div>
              )} {/* Preferences Tab */} {activeTab === 'preferences' && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">Preferences</h2>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Language
                      </label>
                      <select className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500">
                        <option>English</option>
                        <option>Spanish</option>
                        <option>French</option>
                        <option>German</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Theme
                      </label>
                      <select className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500">
                        <option>Light</option>
                        <option>Dark</option>
                        <option>Auto</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">
                        Time Zone
                      </label>
                      <select className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500">
                        <option>Pacific Time (PT)</option>
                        <option>Mountain Time (MT)</option>
                        <option>Central Time (CT)</option>
                        <option>Eastern Time (ET)</option>
                      </select>
                    </div>

                    <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold">
                      Save Changes
                    </button>

                    <div className="pt-3 border-t border-gray-200">
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">Quick links</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <Link href="/settings/language" className="text-sm px-3 py-2 rounded border border-gray-200 hover:bg-gray-50 text-blue-700 font-semibold">
                          Language preferences
                        </Link>
                        <Link href="/feed/scheduled" className="text-sm px-3 py-2 rounded border border-gray-200 hover:bg-gray-50 text-blue-700 font-semibold">
                          Scheduled posts calendar
                        </Link>
                        <Link href="/workshops" className="text-sm px-3 py-2 rounded border border-gray-200 hover:bg-gray-50 text-blue-700 font-semibold">
                          Workshops hub
                        </Link>
                        <Link href="/recordings" className="text-sm px-3 py-2 rounded border border-gray-200 hover:bg-gray-50 text-blue-700 font-semibold">
                          Recordings library
                        </Link>
                        <Link href="/mentions" className="text-sm px-3 py-2 rounded border border-gray-200 hover:bg-gray-50 text-blue-700 font-semibold">
                          Mentions feed
                        </Link>
                        <Link href="/ai/assistant" className="text-sm px-3 py-2 rounded border border-gray-200 hover:bg-gray-50 text-blue-700 font-semibold">
                          AI assistant
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )} {/* Data Tab */} {activeTab === 'data' && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">Data & Download</h2>
                  {dataMessage && <p role="status" className="mb-3 text-sm text-gray-700">{dataMessage}</p>}
                  
                  <div className="space-y-3">
                    <div className="border border-gray-200 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-900 mb-2">Download your data</h3>
                      <p className="text-sm text-gray-600 mb-4">
                        Get a copy of your MXLinkin data including profile, connections, posts, and more.
                      </p>
                      <button type="button" onClick={handleDownloadData} disabled={dataAction !== null} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 disabled:opacity-50">
                        <Download className="h-4 w-4" />
                        {dataAction === 'download' ? 'Preparing...' : 'Request Archive'}
                      </button>
                    </div>

                    <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                      <h3 className="font-semibold text-red-900 mb-2">Delete your account</h3>
                      <p className="text-sm text-red-700 mb-4">
                        Schedule deletion of your account and associated data in 30 days.
                      </p>
                      <button type="button" onClick={handleDeleteDataAccount} disabled={dataAction !== null} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold disabled:opacity-50">
                        {dataAction === 'delete' ? 'Scheduling...' : 'Delete Account'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

