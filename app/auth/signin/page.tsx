'use client'

export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { safeCallbackPath } from '@/lib/safe-callback-path'
import { Suspense, useState } from 'react'
import { Eye, EyeOff, AlertCircle, ChevronDown } from 'lucide-react'

type DemoAccount = {
  email: string
  role: string
  label: string
  isAdmin?: boolean
}

const initialDemoAccounts: DemoAccount[] = [
  { email: 'alex.kim@demo.com', role: 'VP Engineering · Super Admin', label: 'ADMIN', isAdmin: true },
  { email: 'sarah.anderson@demo.com', role: 'Software Engineer', label: 'USER (FREE)' },
  { email: 'michael.chen@demo.com', role: 'Product Manager', label: 'USER (PREMIUM)' },
  { email: 'jessica.martinez@demo.com', role: 'CEO / Founder', label: 'USER (BUSINESS)' },
]

const moreDemoAccounts: DemoAccount[] = [
  { email: 'david.thompson@demo.com', role: 'Tech Recruiter', label: 'USER (RECRUITER)' },
  { email: 'emily.williams@demo.com', role: 'UX Designer', label: 'USER (FREE)' },
  { email: 'james.rodriguez@demo.com', role: 'Sales Director', label: 'SALES NAV' },
  { email: 'sophia.patel@demo.com', role: 'Data Scientist', label: 'USER (PREMIUM)' },
  { email: 'robert.johnson@demo.com', role: 'Marketing Manager', label: 'USER (FREE)' },
]

function DemoCredentialRow({
  account,
  onSelect,
}: {
  account: DemoAccount
  onSelect: (account: DemoAccount) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(account)}
      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition-colors border text-left cursor-pointer ${account.isAdmin
          ? 'border-red-200 bg-red-50/60 hover:bg-red-100/70 hover:border-red-300'
          : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
        }`}
    >
      {/* Left: Role */}
      <span
        className={`shrink-0 font-bold text-[11px] tracking-tight ${account.isAdmin ? 'text-red-600' : 'text-slate-800'
          }`}
      >
        {account.label}
      </span>

      <span className="flex items-center gap-1.5 min-w-0 text-slate-500 font-mono text-[11px]">
        <span className="truncate">{account.email}</span>
      </span>
    </button>
  )
}

function SignInForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showAllAccounts, setShowAllAccounts] = useState(false)
  const [showDemoPanel, setShowDemoPanel] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const callbackUrl = safeCallbackPath(searchParams?.get('callbackUrl'))

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid email or password')
      } else if (result?.ok) {
        router.push(callbackUrl)
        router.refresh()
      }
    } catch (caughtError) {
      setError('An unexpected error occurred. Please try again.')
      console.error(caughtError)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleOAuthSignIn(provider: string) {
    setIsLoading(true)
    try {
      await signIn(provider, { callbackUrl })
    } catch (caughtError) {
      console.error(caughtError)
      setIsLoading(false)
    }
  }

  const demoSetting = process.env.NEXT_PUBLIC_DEMO_MODE ?? process.env.DEMO_MODE
  const isDemoMode = process.env.NODE_ENV !== 'production' &&
    ['true', '1', 'on', 'yes'].includes(demoSetting?.trim().toLowerCase() ?? '')

  function applyDemoAccount(account: DemoAccount) {
    if (process.env.NODE_ENV === 'production') return

    setEmail(account.email)
    setPassword('demo1234')
    setTimeout(() => document.getElementById('password')?.focus(), 100)
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <Link
        href="/"
        className="fixed left-4 top-4 z-50 flex items-center gap-2 sm:left-6 sm:top-6"
        aria-label="MXLinkin home"
      >
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0a66c2] text-sm font-bold text-white shadow-sm">
          MX
        </span>
        <span className="text-xl font-bold tracking-tight text-[#0a66c2]">
          MXLinkin
        </span>
      </Link>

      <main className="flex-1 flex flex-col items-center px-4 pt-14 pb-20">
        {/* Heading — LinkedIn style */}
        <h1 className="text-[32px] font-semibold text-slate-900 text-center tracking-tight leading-tight">
          Sign in
        </h1>
        <p className="mt-1 text-sm text-slate-600 text-center">
          Stay updated on your professional world
        </p>

        {/* Form Card */}
        <div className="mt-7 w-full max-w-[400px]">
          {/* Error Message */}
          {error ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 flex items-start gap-2 font-medium"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          ) : null}

          {/* Sign-in Form */}
          <form className="space-y-4 rounded-xl border border-slate-300 p-6" onSubmit={handleSubmit}>

            {/* Demo credentials — collapsible so the card stays LinkedIn-clean */}
            {isDemoMode && (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowDemoPanel((current) => !current)}
                  aria-expanded={showDemoPanel}
                  aria-controls="demo-credentials-panel"
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-left cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-600">
                    Demo credentials <span className="font-normal text-slate-400">(tap to fill)</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${showDemoPanel ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {showDemoPanel && (
                  <div className="px-3 pb-3 space-y-1.5">
                    {initialDemoAccounts.map((account) => (
                      <DemoCredentialRow
                        key={account.email}
                        account={account}
                        onSelect={applyDemoAccount}
                      />
                    ))}

                    {showAllAccounts &&
                      moreDemoAccounts.map((account) => (
                        <DemoCredentialRow
                          key={account.email}
                          account={account}
                          onSelect={applyDemoAccount}
                        />
                      ))}

                    <button
                      type="button"
                      onClick={() => setShowAllAccounts(!showAllAccounts)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0a66c2] transition-colors cursor-pointer pt-1"
                    >
                      <span>{showAllAccounts ? 'show less' : 'show more'}</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-200 ${showAllAccounts ? 'rotate-180' : ''
                          }`}
                      />
                    </button>
                  </div>
                )}
              </div>
            )}


            {/* Email or Phone Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email or phone
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  disabled={isLoading}
                  className="w-full rounded-lg border border-slate-600 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-800 focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2] transition disabled:opacity-50"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-[13px] font-semibold text-[#0a66c2] hover:text-[#004182] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  disabled={isLoading}
                  className="w-full rounded-lg border border-slate-600 bg-white px-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-800 focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2] transition disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <label className="flex items-center gap-2 cursor-pointer select-none w-fit">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-400 text-[#0a66c2] focus:ring-[#0a66c2]/20 cursor-pointer"
              />
              <span className="text-xs text-slate-600">Remember me</span>
            </label>

            {/* Submit Button — LinkedIn pill */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-full bg-[#0a66c2] hover:bg-[#004182] text-white font-semibold py-3 text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign in</span>
              )}
            </button>
          </form>

          {/* Divider — LinkedIn "or" */}
          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-300" />
            <span className="text-xs text-slate-500">or</span>
            <span className="h-px flex-1 bg-slate-300" />
          </div>

          {/* Social Login Buttons — LinkedIn pills */}
          <div className="space-y-2.5">
            {/* Google */}
            <button
              type="button"
              onClick={() => handleOAuthSignIn('google')}
              disabled={isLoading}
              className="w-full rounded-full border border-slate-700 bg-white py-2.5 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-900 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
            >
              <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Apple */}
            <button
              type="button"
              onClick={() => handleOAuthSignIn('apple')}
              disabled={isLoading}
              className="w-full rounded-full border border-slate-700 bg-white py-2.5 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-900 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
            >
              <svg className="h-4.5 w-4.5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              <span>Sign in with Apple</span>
            </button>

            {/* Microsoft */}
            <button
              type="button"
              onClick={() => handleOAuthSignIn('microsoft-entra-id')}
              disabled={isLoading}
              className="w-full rounded-full border border-slate-700 bg-white py-2.5 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-900 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
            >
              <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 23 23">
                <path fill="#f35325" d="M1 1h10v10H1z" />
                <path fill="#81bc06" d="M12 1h10v10H12z" />
                <path fill="#05a6f0" d="M1 12h10v10H1z" />
                <path fill="#ffba08" d="M12 12h10v10H1z" />
              </svg>
              <span>Sign in with Microsoft</span>
            </button>
          </div>



          {/* Join link — LinkedIn style */}
          <p className="mt-8 text-center text-sm text-slate-600">
            New to MXLinkin?{' '}
            <Link
              href="/onboarding"
              className="font-semibold text-[#0a66c2] hover:text-[#004182] hover:underline"
            >
              Join now
            </Link>
          </p>
        </div>
      </main>

      {/* Footer — LinkedIn-style minimal bottom links */}
      <footer className="pb-8">
        <div className="max-w-[960px] mx-auto px-4">
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-slate-500">
            <li>
              <Link href="/" className="hover:text-[#0a66c2] hover:underline">
                About
              </Link>
            </li>
            <li>
              <Link href="/auth/signup" className="hover:text-[#0a66c2] hover:underline">
                User Agreement
              </Link>
            </li>
            <li>
              <Link href="/" className="hover:text-[#0a66c2] hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/" className="hover:text-[#0a66c2] hover:underline">
                Cookie Policy
              </Link>
            </li>
            <li>
              <Link href="/" className="hover:text-[#0a66c2] hover:underline">
                Help
              </Link>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  )
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-slate-900 flex items-center justify-center">
          <div className="px-8 py-6 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#0a66c2] border-r-transparent" />
            <p className="mt-4 text-sm font-medium text-slate-600">Loading sign-in...</p>
          </div>
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  )
}
