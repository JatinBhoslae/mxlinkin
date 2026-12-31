'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { 
  Globe, 
  Eye, 
  Moon, 
  Sun, 
  Monitor, 
  Mail, 
  CheckCircle, 
  Calendar, 
  Clock, 
  Languages, 
  Layout, 
  Sliders 
} from 'lucide-react'

interface Preferences {
  language: string
  timeZone: string
  dateFormat: string
  timeFormat: '12h' | '24h'
  theme: 'light' | 'dark' | 'system'
  emailDigest: 'daily' | 'weekly' | 'never'
  contentLanguages: string[]
  showOnlineStatus: boolean
  autoPlayVideos: boolean
  densityMode: 'comfortable' | 'compact'
  startPage: string
}

export default function PreferencesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [preferences, setPreferences] = useState<Preferences>({
    language: 'English (US)',
    timeZone: 'Pacific Time (PT)',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    theme: 'system',
    emailDigest: 'weekly',
    contentLanguages: ['English', 'Spanish'],
    showOnlineStatus: true,
    autoPlayVideos: false,
    densityMode: 'comfortable',
    startPage: 'feed'
  })

  useEffect(() => {
    const fetchPreferences = async () => {
      await new Promise(resolve => setTimeout(resolve, 900))
      setLoading(false)
    }
    void fetchPreferences()
  }, [])

  const handleSavePreferences = async () => {
    setSaving(true)
    await new Promise(resolve => setTimeout(resolve, 1000))
    setSaving(false)
    alert('Preferences saved successfully!')
  }

  const toggleContentLanguage = (language: string) => {
    if (preferences.contentLanguages.includes(language)) {
      setPreferences({
        ...preferences,
        contentLanguages: preferences.contentLanguages.filter(l => l !== language)
      })
    } else {
      setPreferences({
        ...preferences,
        contentLanguages: [...preferences.contentLanguages, language]
      })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
        <Header />
        <main className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-300 rounded w-1/3"></div>
            <div className="h-64 bg-gray-300 rounded"></div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <main className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Sliders className="w-8 h-8 text-blue-700" />
            Preferences
          </h1>
          <p className="text-gray-600">
            Customize your MXLinkin experience
          </p>
        </div>

          {/* Language & Region */}
          <div className="bg-white rounded-lg border border-gray-200 mb-6">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Globe className="w-6 h-6 text-blue-700" />
                Language & Region
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Languages className="w-4 h-4" />
                    Display Language
                  </label>
                  <select
                    value={preferences.language}
                    onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option>English (US)</option>
                    <option>English (UK)</option>
                    <option>Spanish</option>
                    <option>French</option>
                    <option>German</option>
                    <option>Chinese (Simplified)</option>
                    <option>Japanese</option>
                    <option>Portuguese</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Time Zone
                  </label>
                  <select
                    value={preferences.timeZone}
                    onChange={(e) => setPreferences({ ...preferences, timeZone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option>Pacific Time (PT)</option>
                    <option>Mountain Time (MT)</option>
                    <option>Central Time (CT)</option>
                    <option>Eastern Time (ET)</option>
                    <option>UTC</option>
                    <option>GMT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Date Format
                  </label>
                  <select
                    value={preferences.dateFormat}
                    onChange={(e) => setPreferences({ ...preferences, dateFormat: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY (12/31/2026)</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY (31/12/2026)</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-31)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Time Format
                  </label>
                  <select
                    value={preferences.timeFormat}
                    onChange={(e) => setPreferences({ ...preferences, timeFormat: e.target.value as '12h' | '24h' })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="12h">12-hour (3:00 PM)</option>
                    <option value="24h">24-hour (15:00)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Content Languages
                </label>
                <p className="text-sm text-gray-600 mb-3">
                  Select languages for content you&apos;d like to see in your feed
                </p>
                <div className="flex flex-wrap gap-2">
                  {['English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Portuguese', 'Italian'].map(language => (
                    <button
                      key={language}
                      onClick={() => toggleContentLanguage(language)}
                      className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                        preferences.contentLanguages.includes(language)
                          ? 'bg-blue-700 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {language} {preferences.contentLanguages.includes(language) && (
                        <CheckCircle className="w-4 h-4 inline ml-2" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div className="bg-white rounded-lg border border-gray-200 mb-6">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Layout className="w-6 h-6 text-blue-700" />
                Appearance
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Theme
                </label>
                <div className="grid grid-cols-3 gap-4">
                  <button
                    onClick={() => setPreferences({ ...preferences, theme: 'light' })}
                    className={`p-4 border-2 rounded-lg transition ${
                      preferences.theme === 'light'
                        ? 'border-blue-700 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Sun className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-900 text-center">Light</p>
                  </button>
                  <button
                    onClick={() => setPreferences({ ...preferences, theme: 'dark' })}
                    className={`p-4 border-2 rounded-lg transition ${
                      preferences.theme === 'dark'
                        ? 'border-blue-700 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Moon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-900 text-center">Dark</p>
                  </button>
                  <button
                    onClick={() => setPreferences({ ...preferences, theme: 'system' })}
                    className={`p-4 border-2 rounded-lg transition ${
                      preferences.theme === 'system'
                        ? 'border-blue-700 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Monitor className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-900 text-center">System</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Feed Density
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setPreferences({ ...preferences, densityMode: 'comfortable' })}
                    className={`p-4 border-2 rounded-lg transition text-left ${
                      preferences.densityMode === 'comfortable'
                        ? 'border-blue-700 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <p className="font-semibold text-gray-900 mb-1">Comfortable</p>
                    <p className="text-sm text-gray-600">More spacing, easier to read</p>
                  </button>
                  <button
                    onClick={() => setPreferences({ ...preferences, densityMode: 'compact' })}
                    className={`p-4 border-2 rounded-lg transition text-left ${
                      preferences.densityMode === 'compact'
                        ? 'border-blue-700 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <p className="font-semibold text-gray-900 mb-1">Compact</p>
                    <p className="text-sm text-gray-600">More content per page</p>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Content Preferences */}
          <div className="bg-white rounded-lg border border-gray-200 mb-6">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Eye className="w-6 h-6 text-blue-700" />
                Content Preferences
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900 mb-1">Auto-play videos</p>
                  <p className="text-sm text-gray-600">
                    Videos will play automatically as you scroll
                  </p>
                </div>
                <button
                  onClick={() => setPreferences({ ...preferences, autoPlayVideos: !preferences.autoPlayVideos })}
                  className={`relative inline-flex h-8 w-14 items-center rounded-full transition ${
                    preferences.autoPlayVideos ? 'bg-blue-700' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition ${
                      preferences.autoPlayVideos ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900 mb-1">Show online status</p>
                  <p className="text-sm text-gray-600">
                    Let others see when you&apos;re active on MXLinkin
                  </p>
                </div>
                <button
                  onClick={() => setPreferences({ ...preferences, showOnlineStatus: !preferences.showOnlineStatus })}
                  className={`relative inline-flex h-8 w-14 items-center rounded-full transition ${
                    preferences.showOnlineStatus ? 'bg-blue-700' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition ${
                      preferences.showOnlineStatus ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Layout className="w-4 h-4" />
                  Start Page
                </label>
                <select
                  value={preferences.startPage}
                  onChange={(e) => setPreferences({ ...preferences, startPage: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="feed">Home Feed</option>
                  <option value="network">My Network</option>
                  <option value="jobs">Jobs</option>
                  <option value="messages">Messages</option>
                  <option value="notifications">Notifications</option>
                </select>
              </div>
            </div>
          </div>

          {/* Email Preferences */}
          <div className="bg-white rounded-lg border border-gray-200 mb-6">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Mail className="w-6 h-6 text-blue-700" />
                Email Digest
              </h3>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">
                Receive a summary of your MXLinkin activity
              </p>
              <select
                value={preferences.emailDigest}
                onChange={(e) => setPreferences({ ...preferences, emailDigest: e.target.value as 'daily' | 'weekly' | 'never' })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="daily">Daily Digest</option>
                <option value="weekly">Weekly Digest</option>
                <option value="never">Never</option>
              </select>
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
              onClick={handleSavePreferences}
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
                  Save Preferences
                </>
              )}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }
