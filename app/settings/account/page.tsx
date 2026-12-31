'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { signOut, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PhoneNumberInput } from '@/components/PhoneNumberInput'
import { validPhone } from '@/lib/qa-validation'
import { Modal } from '@/components/ui/Modal'
import SettingsOverview from '../page'
import SubscriptionStatus from '@/components/subscription-status'
import BillingPortalButton from '@/components/billing-portal-button'
import { 
  Settings, 
  User,
  Mail,
  Lock,
  Globe,
  Eye,
  EyeOff,
  Shield,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Save,
  Home,
  CreditCard,
  Bell,
  HelpCircle
} from 'lucide-react'

export default function AccountSettingsPage() {
  const { data: session, update: updateSession } = useSession()
  const router = useRouter()
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!profileMenuOpen) return
    const outside = (event: MouseEvent) => { if (!profileMenuRef.current?.contains(event.target as Node)) setProfileMenuOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setProfileMenuOpen(false) }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape) }
  }, [profileMenuOpen])
  const [activeView, setActiveView] = useState<'overview' | 'account' | 'purchase'>('overview')
  const [targetSection, setTargetSection] = useState<string | null>(null)
  const [billing, setBilling] = useState<{ tier: string; subscription: unknown } | null>(null)
  const [billingError, setBillingError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false)
  
  const [accountData, setAccountData] = useState({
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    phoneNumber: '',
    language: 'en',
    timezone: 'America/Los_Angeles',
    emailFrequency: 'daily'
  })

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)

  useEffect(() => {
    const section = window.location.hash.slice(1)
    if (section === 'security' || section === 'two-factor') {
      setActiveView('account')
      setTargetSection(section)
    }
  }, [])

  useEffect(() => {
    if (activeView !== 'account' || !targetSection) return
    document.getElementById(targetSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTargetSection(null)
  }, [activeView, targetSection])

  useEffect(() => {
    if (!session?.user?.id) return
    const controller = new AbortController()
    fetch('/api/settings', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Settings load failed')
      const data = await response.json()
      setAccountData(current => ({ ...current, email: data.email || '', phoneNumber: data.phone || '', language: data.language || 'en', timezone: data.timezone || 'Asia/Kolkata', emailFrequency: data.emailFrequency || 'weekly' }))
      setTwoFactorEnabled(Boolean(data.twoFactorEnabled))
    }).catch(error => { if (!controller.signal.aborted) console.error('Settings load failed', error) })
    return () => controller.abort()
  }, [session?.user?.id])

  useEffect(() => {
    if (activeView !== 'purchase') return
    const controller = new AbortController()
    setBillingError(false)
    fetch('/api/payments/subscription', { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Billing load failed')
      return response.json()
    }).then(setBilling).catch(() => { if (!controller.signal.aborted) setBillingError(true) })
    return () => controller.abort()
  }, [activeView])

  // QA: reject incomplete phone numbers before account settings submission.
  const handleSave = async () => {
    if (!validPhone(accountData.phoneNumber)) { alert("Choose a country code and enter a valid phone number."); return }
    setLoading(true)
    try {
      const response = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: accountData.phoneNumber || null, accountPreferences: { language: accountData.language, timezone: accountData.timezone, emailFrequency: accountData.emailFrequency } }) })
      if (!response.ok) throw new Error('Settings could not be saved')
      alert('Settings saved successfully.')
    } catch (error) { alert(error instanceof Error ? error.message : 'Settings could not be saved') }
    finally { setLoading(false) }
  }

  const handleChangeEmail = async () => {
    const email = window.prompt('Enter your new email address:')?.trim()
    if (!email) return
    const password = window.prompt('Enter your current password to confirm:')
    if (!password) return
    try {
      const response = await fetch('/api/settings/email-change', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not send verification code')
      const code = window.prompt('Enter the verification code sent to your new email:')?.trim()
      if (!code) return
      const verification = await fetch('/api/settings/email-change', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
      const result = await verification.json()
      if (!verification.ok) throw new Error(result.error || 'Email verification failed')
      setAccountData(current => ({ ...current, email: result.email }))
      await updateSession()
      alert('Email changed successfully.')
    } catch (error) { alert(error instanceof Error ? error.message : 'Email change failed') }
  }

  const handleChangePassword = async () => {
    if (accountData.newPassword !== accountData.confirmPassword) { alert('Passwords do not match!'); return }
    if (accountData.newPassword.length < 8) { alert('Password must be at least 8 characters long!'); return }
    try {
      const response = await fetch('/api/settings/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: accountData.currentPassword, newPassword: accountData.newPassword }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Password update failed')
      alert('Password updated successfully!')
      setAccountData(current => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' }))
    } catch (error) { alert(error instanceof Error ? error.message : 'Password update failed') }
  }

  const handleDeleteAccount = async () => {
    const doubleConfirm = prompt('Type DELETE to confirm account deletion:')
    if (doubleConfirm !== 'DELETE') return
    try {
      const response = await fetch('/api/settings/account', { method: 'DELETE' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Account deletion request failed')
      alert(`Account deletion scheduled for ${new Date(data.scheduledFor).toLocaleDateString()}.`)
    } catch (error) { alert(error instanceof Error ? error.message : 'Account deletion request failed') }
  }

  const handleEnable2FA = () => router.push('/settings/security/2fa')

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <header className="flex h-16 items-center justify-between border-b border-shell-border bg-white px-5 sm:px-8">
        <Link href="/feed" className="group flex shrink-0 items-center gap-2.5"><span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#0a66c2] text-sm font-bold tracking-tight text-white shadow-sm transition-transform group-hover:scale-105">MX</span><span className="text-xl font-bold tracking-tight text-[#0a66c2]">MXLinkin</span></Link>
        <div className="flex items-center gap-4">
          <Link href="/help" aria-label="Help center" className="text-sm font-semibold text-gray-600 hover:text-blue-700">?</Link>
          <div ref={profileMenuRef} className="relative">
            <button type="button" onClick={() => setProfileMenuOpen(open => !open)} aria-expanded={profileMenuOpen} aria-label="Open profile menu" className="rounded-full focus-visible:outline-2 focus-visible:outline-blue-700">
              {session?.user?.image ? <img src={session.user.image} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">{(session?.user?.name || 'U').charAt(0).toUpperCase()}</span>}
            </button>
            {profileMenuOpen && <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-lg border border-gray-200 bg-white text-sm shadow-lg">
              <Link href="/profile" onClick={() => setProfileMenuOpen(false)} className="flex items-center gap-3 p-4 hover:bg-gray-50">
                {session?.user?.image ? <img src={session.user.image} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-700 font-bold text-white">{(session?.user?.name || 'U').charAt(0).toUpperCase()}</span>}
                <span className="min-w-0"><span className="block truncate font-semibold text-gray-900">{session?.user?.name || 'MXLinkin Member'}</span><span className="block truncate text-xs text-gray-600">{session?.user?.email}</span></span>
              </Link>
              <Link href="/help" onClick={() => setProfileMenuOpen(false)} className="block border-t border-gray-100 px-4 py-3 text-gray-700 hover:bg-gray-50">Help center</Link>
              <button type="button" onClick={() => signOut({ callbackUrl: '/search/people' })} className="block w-full border-t border-gray-100 px-4 py-3 text-left text-gray-700 hover:bg-gray-50">Sign out</button>
              <Link href="/feed" onClick={() => setProfileMenuOpen(false)} className="block border-t border-gray-100 px-4 py-3 text-gray-700 hover:bg-gray-50">Go to MXLinkin</Link>
            </div>}
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 lg:flex-row lg:items-start">
        <aside className="w-full shrink-0 border-r border-shell-border bg-white p-4 lg:sticky lg:top-0 lg:min-h-[calc(100vh-4rem)] lg:w-72">
          <div className="flex items-center gap-3 border-b border-shell-border pb-4 text-left">
            {session?.user?.image ? <img src={session.user.image} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-700 text-2xl font-bold text-white">{(session?.user?.name || 'U').charAt(0).toUpperCase()}</div>}
            <div className="min-w-0"><p className="font-bold text-gray-900">{session?.user?.name || 'MXLinkin Member'}</p>
            <p className="mt-1 break-all text-sm text-gray-500">{session?.user?.email || ''}</p></div>
          </div>
          <nav aria-label="Settings navigation" className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            <button type="button" onClick={() => setActiveView('overview')} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-blue-50 ${activeView === 'overview' ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-700'}`}><Home className="h-5 w-5" />Overview</button>
            <button type="button" onClick={() => setActiveView('account')} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-blue-50 ${activeView === 'account' ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-700'}`}><Settings className="h-5 w-5" />Account Settings</button>
            <button type="button" onClick={() => setActiveView('purchase')} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-blue-50 ${activeView === 'purchase' ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-700'}`}><CreditCard className="h-5 w-5" />Purchase</button>
            {/* Sidebar links temporarily hidden
            <Link href="/settings/security" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50"><Shield className="h-5 w-5" />Security</Link>
            <Link href="/settings/notifications" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50"><Bell className="h-5 w-5" />Notifications</Link>
            <Link href="/settings/privacy" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50"><Lock className="h-5 w-5" />Privacy</Link>
            <Link href="/settings/language" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50"><Globe className="h-5 w-5" />Language &amp; Region</Link>
            <Link href="/help" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50"><HelpCircle className="h-5 w-5" />Help &amp; Support</Link>
            */}
          </nav>
        </aside>
        <main id="account" className="min-w-0 flex-1 p-4 lg:p-6">
          <div className="py-2 text-gray-900">
            <h1 className="text-2xl font-bold">{activeView === 'overview' ? 'Overview' : activeView === 'purchase' ? 'Purchase' : 'Account Settings'}</h1>
          </div>

          <div className="mt-3" />
          {activeView === 'overview' ? <SettingsOverview embedded onSecuritySection={(section) => { setTargetSection(section); setActiveView('account') }} /> : activeView === 'purchase' ? (
            <section className="space-y-3">
              <div className="rounded-xl border border-shell-border bg-white p-4"><h2 className="text-xl font-bold text-gray-900">Billing &amp; Subscription</h2><p className="mt-1 text-sm text-gray-600">Manage your subscription, billing information, and invoices</p></div>
              <div className="rounded-xl border border-shell-border bg-white p-4"><h3 className="mb-2 font-semibold text-gray-900">Current Subscription</h3>{billingError ? <p role="alert" className="text-sm text-red-700">Unable to load billing information.</p> : <SubscriptionStatus />}</div>
              {Boolean(billing?.subscription) && <div className="rounded-xl border border-shell-border bg-white p-4"><h3 className="font-semibold text-gray-900">Billing Management</h3><p className="my-2 text-sm text-gray-600">Update payment methods and view invoices.</p><BillingPortalButton /></div>}
              {billing?.tier === 'FREE' && <div className="rounded-xl border border-blue-200 bg-blue-50 p-4"><h3 className="font-semibold text-blue-900">Unlock Premium Features</h3><p className="my-2 text-sm text-blue-700">Upgrade to access premium features.</p><Link href="/premium" className="inline-block rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white">View Plans</Link></div>}
            </section>
          ) : <>
          <section id="personal" className="mb-2 scroll-mt-24 rounded-xl border border-shell-border bg-white p-3 shadow-sm">
            <div className="flex items-start gap-3"><User className="h-6 w-6 shrink-0 text-blue-700" /><div><h2 className="text-xl font-bold text-gray-900">Personal Information</h2><p className="text-sm text-gray-600">Your basic account details</p></div></div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end"><div><p className="mb-1 text-sm font-semibold text-gray-900">Full Name</p><p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-800">{session?.user?.name || 'Not provided'}</p></div><div><p className="mb-1 text-sm font-semibold text-gray-900">Email Address</p><p className="break-all rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-800">{session?.user?.email || 'Not provided'}</p></div><Link href="/profile" className="rounded-lg border border-blue-700 px-4 py-3 text-center text-sm font-semibold text-blue-700 hover:bg-blue-50">Edit Profile</Link></div>
          </section>

          {/* Email Settings */}
          <div className="mb-2 rounded-xl border border-shell-border bg-white p-3 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Mail className="w-6 h-6 text-blue-700" />
              Email Address
            </h2>
            
            <div className="space-y-2">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  Primary Email
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex-1 px-4 py-3 bg-gray-100 border border-gray-300 rounded-lg text-gray-900 font-semibold">
                    {accountData.email}
                  </div>
                  <button
                    onClick={handleChangeEmail}
                    className="px-5 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                  >
                    Change Email
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  Email Frequency
                </label>
                <select
                  value={accountData.emailFrequency}
                  onChange={(e) => setAccountData({ ...accountData, emailFrequency: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="realtime" disabled>Real-time notifications (unavailable)</option>
                  <option value="daily">Daily digest</option>
                  <option value="weekly">Weekly digest</option>
                  <option value="never">Never</option>
                </select>
              </div>
            </div>
          </div>

          {/* Password Settings */}
          <div id="security" className="scroll-mt-24 mb-2 rounded-xl border border-shell-border bg-white p-3 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Lock className="w-6 h-6 text-blue-700" />
              Change Password
            </h2>
            
            <div className="space-y-2">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={accountData.currentPassword}
                    onChange={(e) => setAccountData({ ...accountData, currentPassword: e.target.value })}
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={accountData.newPassword}
                    onChange={(e) => setAccountData({ ...accountData, newPassword: e.target.value })}
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Password must be at least 8 characters long
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={accountData.confirmPassword}
                  onChange={(e) => setAccountData({ ...accountData, confirmPassword: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Confirm new password"
                />
              </div>

              <button
                onClick={handleChangePassword}
                disabled={!accountData.currentPassword || !accountData.newPassword || !accountData.confirmPassword}
                className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Update Password
              </button>
            </div>
          </div>

          {/* Two-Factor Authentication */}
          <div id="two-factor" className="scroll-mt-24 mb-2 rounded-xl border border-shell-border bg-white p-3 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Shield className="w-6 h-6 text-blue-700" />
              Two-Factor Authentication
            </h2>
            
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-900 mb-1">
                  Two-Factor Authentication (2FA)
                </p>
                <p className="text-sm text-gray-600">
                  Add an extra layer of security to your account
                </p>
                {twoFactorEnabled && (
                  <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Two-factor authentication is enabled
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link
                    href="/settings/security"
                    className="text-sm font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Open Security Trust Center
                  </Link>
                  <Link
                    href="/settings/security/2fa"
                    className="text-sm font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Manage advanced 2FA setup
                  </Link>
                </div>
              </div>
              <button
                onClick={handleEnable2FA}
                className={`px-6 py-3 rounded-lg font-semibold transition ${
                  twoFactorEnabled
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-blue-700 hover:bg-blue-800 text-white'
                }`}
              >
                Manage 2FA
              </button>
            </div>
          </div>

          {/* Phone Number */}
          <div id="contact" className="mb-2 rounded-xl border border-shell-border bg-white p-3 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <User className="w-6 h-6 text-blue-700" />
              Contact Information
            </h2>
            
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1">
                Phone Number
              </label>
              <PhoneNumberInput name="phoneNumber" value={accountData.phoneNumber} onChange={phoneNumber=>setAccountData(prev=>({...prev,phoneNumber}))}/>
              <p className="text-xs text-gray-500 mt-1">
                Used for account recovery and two-factor authentication
              </p>
            </div>
          </div>

          {/* Preferences */}
          <div id="preferences" className="mb-2 rounded-xl border border-shell-border bg-white p-3 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
              <Globe className="w-6 h-6 text-blue-700" />
              Preferences
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  Language
                </label>
                <select
                  value={accountData.language}
                  onChange={(e) => setAccountData({ ...accountData, language: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                  <option value="zh">Chinese</option>
                  <option value="ja">Japanese</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1">
                  Timezone
                </label>
                <select
                  value={accountData.timezone}
                  onChange={(e) => setAccountData({ ...accountData, timezone: e.target.value })}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="Europe/London">London (GMT)</option>
                  <option value="Europe/Paris">Paris (CET)</option>
                  <option value="Asia/Kolkata">India (IST)</option>
                  <option value="Asia/Tokyo">Tokyo (JST)</option>
                  <option value="Asia/Shanghai">Shanghai (CST)</option>
                </select>
              </div>
            </div>
          </div>

          <button onClick={handleSave} disabled={loading} className="mb-3 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">{loading ? 'Saving...' : 'Save Changes'}</button>
          {/* Danger Zone */}
          <div className="bg-red-50 border-2 border-red-300 rounded-lg p-3">
            <h2 className="text-lg font-bold text-red-900 mb-2 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6" />
              Danger Zone
            </h2>
            
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-red-900 mb-1">
                  Delete Account
                </p>
                <p className="text-sm text-red-800">
                  Permanently delete your account and all associated data. This action cannot be undone.
                </p>
              </div>
              <button
                onClick={() => setShowDeleteAccountModal(true)}
                className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Account
              </button>
            </div>
          </div>
          </>}
        </main>
      </div>

      <Modal
        isOpen={showDeleteAccountModal}
        onClose={() => setShowDeleteAccountModal(false)}
        title="Delete account?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This action cannot be undone and all your data will be permanently deleted.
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
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Continue
          </button>
        </div>
      </Modal>
    </div>
  )
}
