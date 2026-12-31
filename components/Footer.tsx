'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { ChevronDown, Plus, X } from 'lucide-react'

export interface FooterProps {
  variant?: 'default' | 'sidebar' | 'compact'
  className?: string
}

export function Footer({ variant = 'default', className = '' }: FooterProps = {}) {
  const currentYear = new Date().getFullYear()

  // Dropdown & Modal States
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [businessOpen, setBusinessOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [overlayPrivacyOpen, setOverlayPrivacyOpen] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('en')

  const privacyRef = useRef<HTMLDivElement>(null)
  const businessRef = useRef<HTMLDivElement>(null)
  const moreOverlayRef = useRef<HTMLDivElement>(null)

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (privacyRef.current && !privacyRef.current.contains(event.target as Node)) {
        setPrivacyOpen(false)
      }
      if (businessRef.current && !businessRef.current.contains(event.target as Node)) {
        setBusinessOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setPrivacyOpen(false)
        setBusinessOpen(false)
        setMoreOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // Prevent background scrolling when More overlay is open
  useEffect(() => {
    if (moreOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [moreOpen])

  if (variant === 'compact') {
    return (
      <footer className={`text-center text-[11px] text-gray-500 space-y-2 select-none ${className}`}>
        <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 gap-y-1.5 leading-relaxed">
          <Link href="/about" className="hover:text-[#0a66c2] hover:underline transition-colors">
            About
          </Link>
          <Link href="/accessibility" className="hover:text-[#0a66c2] hover:underline transition-colors">
            Accessibility
          </Link>
          <Link href="/help" className="hover:text-[#0a66c2] hover:underline transition-colors">
            Help Center
          </Link>
          <Link href="/feedback" className="hover:text-[#0a66c2] hover:underline transition-colors">
            Send Feedback
          </Link>

          {/* Privacy & Terms Dropdown */}
          <div ref={privacyRef} className="relative inline-block">
            <button
              type="button"
              onClick={() => {
                setPrivacyOpen((prev) => !prev)
                setBusinessOpen(false)
              }}
              className="inline-flex items-center gap-1 hover:text-[#0a66c2] hover:underline transition-colors focus:outline-none cursor-pointer"
              aria-expanded={privacyOpen}
            >
              <span>Privacy & Terms</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-200 ${
                  privacyOpen ? 'rotate-180 text-[#0a66c2]' : ''
                }`}
              />
            </button>

            {privacyOpen && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 rounded-xl border border-gray-200 bg-white py-2 shadow-xl z-50 text-left animate-in fade-in slide-in-from-bottom-2 duration-150">
                <Link
                  href="/privacy"
                  onClick={() => setPrivacyOpen(false)}
                  className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-[#F3F6F8] hover:text-[#0a66c2] transition-colors"
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/terms"
                  onClick={() => setPrivacyOpen(false)}
                  className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-[#F3F6F8] hover:text-[#0a66c2] transition-colors"
                >
                  User Agreement
                </Link>
                <Link
                  href="/terms"
                  onClick={() => setPrivacyOpen(false)}
                  className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-[#F3F6F8] hover:text-[#0a66c2] transition-colors"
                >
                  Pages Terms
                </Link>
                <Link
                  href="/cookie-policy"
                  onClick={() => setPrivacyOpen(false)}
                  className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-[#F3F6F8] hover:text-[#0a66c2] transition-colors"
                >
                  Cookie Policy
                </Link>
                <Link
                  href="/privacy"
                  onClick={() => setPrivacyOpen(false)}
                  className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-[#F3F6F8] hover:text-[#0a66c2] transition-colors"
                >
                  Your California Privacy Choices
                </Link>
              </div>
            )}
          </div>

          <Link href="/cookie-policy" className="hover:text-[#0a66c2] hover:underline transition-colors">
            Ad Choices
          </Link>
          <Link href="/marketing" className="hover:text-[#0a66c2] hover:underline transition-colors">
            Advertising
          </Link>

          {/* Business Services Dropdown */}
          <div ref={businessRef} className="relative inline-block">
            <button
              type="button"
              onClick={() => {
                setBusinessOpen((prev) => !prev)
                setPrivacyOpen(false)
              }}
              className="inline-flex items-center gap-1 hover:text-[#0a66c2] hover:underline transition-colors focus:outline-none cursor-pointer"
              aria-expanded={businessOpen}
            >
              <span>Business Services</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-200 ${
                  businessOpen ? 'rotate-180 text-[#0a66c2]' : ''
                }`}
              />
            </button>

            {businessOpen && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-80 sm:w-88 rounded-xl border border-gray-200 bg-white p-2 shadow-xl z-50 text-left animate-in fade-in slide-in-from-bottom-2 duration-150">
                <div className="divide-y divide-gray-100">
                  <div className="space-y-0.5 pb-1.5">
                    <Link
                      href="/jobs/post"
                      onClick={() => setBusinessOpen(false)}
                      className="group block rounded-lg px-3 py-2 transition hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2] transition-colors">
                        Post a Job for Free
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Find and hire quality candidates quickly
                      </p>
                    </Link>

                    <Link
                      href="/marketing"
                      onClick={() => setBusinessOpen(false)}
                      className="group block rounded-lg px-3 py-2 transition hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2] transition-colors">
                        Advertise on MXLinkin
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Acquire customers and grow your business
                      </p>
                    </Link>

                    <Link
                      href="/premium"
                      onClick={() => setBusinessOpen(false)}
                      className="group block rounded-lg px-3 py-2 transition hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2] transition-colors">
                        Get Started with Premium
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Reach and engage with buyers and decision makers
                      </p>
                    </Link>

                    <Link
                      href="/learning"
                      onClick={() => setBusinessOpen(false)}
                      className="group block rounded-lg px-3 py-2 transition hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2] transition-colors">
                        Learn with MXLinkin
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Develop skills and advance your career
                      </p>
                    </Link>

                    <Link
                      href="/settings"
                      onClick={() => setBusinessOpen(false)}
                      className="group block rounded-lg px-3 py-2 transition hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2] transition-colors">
                        Admin Center
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Manage billing, licenses, and organization access
                      </p>
                    </Link>
                  </div>

                  <div className="pt-1.5">
                    <Link
                      href="/companies/create"
                      onClick={() => setBusinessOpen(false)}
                      className="group flex items-center justify-between rounded-lg px-3 py-2 transition hover:bg-[#F3F6F8]"
                    >
                      <div>
                        <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2] transition-colors">
                          Create a Company Page
                        </p>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Connect with clients, employees, and community
                        </p>
                      </div>
                      <Plus className="h-4 w-4 shrink-0 text-[#0a66c2]" />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link href="/help" className="hover:text-[#0a66c2] hover:underline transition-colors">
            Get the LinkedIn app
          </Link>

          {/* More Menu (Opens Full-Screen Overlay) */}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="inline-flex items-center gap-1 hover:text-[#0a66c2] hover:underline transition-colors focus:outline-none cursor-pointer"
          >
            <span>More</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        <div className="pt-2 flex items-center justify-center gap-1.5 text-gray-500 text-[11px]">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-[#0a66c2] text-[6px] font-black text-white">
            MX
          </span>
          <span className="font-semibold text-gray-800">MXLinkin</span>
          <span>Corporation © 2026</span>
        </div>

        {/* More Full-Screen Overlay */}
        {moreOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMoreOpen(false)
            }}
          >
            <div
              ref={moreOverlayRef}
              className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 text-left"
            >
              {/* Overlay Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#0a66c2] text-xs font-bold text-white shadow-xs">
                    MX
                  </span>
                  <span className="text-lg font-bold text-gray-900 tracking-tight">
                    MXLinkin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Multi-Column Grid */}
              <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 max-h-[70vh] overflow-y-auto">
                {/* Column 1: General & Community */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">General</h4>
                  <ul className="space-y-2 text-xs text-gray-600">
                    <li>
                      <Link href="/about" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        About
                      </Link>
                    </li>
                    <li>
                      <Link href="/accessibility" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Accessibility
                      </Link>
                    </li>
                    <li>
                      <Link href="/community" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Professional Community Policies
                      </Link>
                    </li>
                    <li>
                      <Link href="/help" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Safety Center
                      </Link>
                    </li>
                    <li>
                      <Link href="/careers" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Careers
                      </Link>
                    </li>
                    <li>
                      <Link href="/help" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Mobile
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Column 2: Business & Solutions */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Business Solutions</h4>
                  <ul className="space-y-2 text-xs text-gray-600">
                    <li>
                      <Link href="/talent" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Talent Solutions
                      </Link>
                    </li>
                    <li>
                      <Link href="/marketing" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Marketing Solutions
                      </Link>
                    </li>
                    <li>
                      <Link href="/sales" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Sales Solutions
                      </Link>
                    </li>
                    <li>
                      <Link href="/marketing" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Advertising
                      </Link>
                    </li>
                    <li>
                      <Link href="/talent" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Small Business
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Column 3: Privacy & Legal */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Privacy & Legal</h4>
                  <ul className="space-y-2 text-xs text-gray-600">
                    <li>
                      <div>
                        <button
                          type="button"
                          onClick={() => setOverlayPrivacyOpen((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-[#0a66c2] hover:underline py-0.5 cursor-pointer"
                        >
                          <span>Privacy & Terms</span>
                          <ChevronDown
                            className={`h-3 w-3 transition-transform duration-200 ${
                              overlayPrivacyOpen ? 'rotate-180 text-[#0a66c2]' : ''
                            }`}
                          />
                        </button>
                        {overlayPrivacyOpen && (
                          <div className="mt-1.5 ml-2 pl-2 border-l-2 border-gray-200 space-y-1.5 py-1">
                            <Link href="/privacy" onClick={() => setMoreOpen(false)} className="block text-[11px] text-gray-500 hover:text-[#0a66c2]">
                              Privacy Policy
                            </Link>
                            <Link href="/terms" onClick={() => setMoreOpen(false)} className="block text-[11px] text-gray-500 hover:text-[#0a66c2]">
                              User Agreement
                            </Link>
                            <Link href="/terms" onClick={() => setMoreOpen(false)} className="block text-[11px] text-gray-500 hover:text-[#0a66c2]">
                              Pages Terms
                            </Link>
                            <Link href="/cookie-policy" onClick={() => setMoreOpen(false)} className="block text-[11px] text-gray-500 hover:text-[#0a66c2]">
                              Cookie Policy
                            </Link>
                            <Link href="/privacy" onClick={() => setMoreOpen(false)} className="block text-[11px] text-gray-500 hover:text-[#0a66c2]">
                              Your California Privacy Choices
                            </Link>
                          </div>
                        )}
                      </div>
                    </li>
                    <li>
                      <Link href="/cookie-policy" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Ad Choices
                      </Link>
                    </li>
                    <li>
                      <Link href="/help" onClick={() => setMoreOpen(false)} className="hover:text-[#0a66c2] hover:underline block py-0.5">
                        Safety Center
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Column 4: Directories & Fast Links */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Directories</h4>
                  <div className="space-y-2.5">
                    <Link
                      href="/help"
                      onClick={() => setMoreOpen(false)}
                      className="group block rounded-lg border border-gray-200 p-2.5 transition hover:border-[#0a66c2] hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2]">
                        Questions?
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Visit our Help Center
                      </p>
                    </Link>

                    <Link
                      href="/settings/privacy"
                      onClick={() => setMoreOpen(false)}
                      className="group block rounded-lg border border-gray-200 p-2.5 transition hover:border-[#0a66c2] hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2]">
                        Manage your account and privacy
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Go to your Settings
                      </p>
                    </Link>

                    <Link
                      href="/help"
                      onClick={() => setMoreOpen(false)}
                      className="group block rounded-lg border border-gray-200 p-2.5 transition hover:border-[#0a66c2] hover:bg-[#F3F6F8]"
                    >
                      <p className="text-xs font-semibold text-gray-900 group-hover:text-[#0a66c2]">
                        Recommendation transparency
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Learn more about Recommended Content
                      </p>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Overlay Bottom Bar */}
              <div className="px-6 sm:px-8 py-3.5 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <label htmlFor="more-language-select" className="text-xs text-gray-600 font-medium">
                    Select Language:
                  </label>
                  <select
                    id="more-language-select"
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-700 font-medium focus:border-[#0a66c2] focus:outline-none"
                  >
                    <option value="en">English (English)</option>
                    <option value="es">Español (Spanish)</option>
                    <option value="fr">Français (French)</option>
                    <option value="de">Deutsch (German)</option>
                    <option value="it">Italiano (Italian)</option>
                    <option value="pt">Português (Portuguese)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-[#0a66c2] text-[6px] font-black text-white">
                    MX
                  </span>
                  <span className="font-semibold text-gray-800">MXLinkin</span>
                  <span>Corporation © 2026</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </footer>
    )
  }

  if (variant === 'sidebar') {
    return (
      <footer className={`text-center text-[11px] text-slate-500 space-y-2 select-none ${className}`}>
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 leading-relaxed">
          <Link href="/about" className="hover:text-[#0A66C2] hover:underline">About</Link>
          <Link href="/accessibility" className="hover:text-[#0A66C2] hover:underline">Accessibility</Link>
          <Link href="/help" className="hover:text-[#0A66C2] hover:underline">Help Center</Link>
          <Link href="/settings" className="hover:text-[#0A66C2] hover:underline">Settings</Link>
        </div>
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 leading-relaxed">
          <Link href="/privacy" className="hover:text-[#0A66C2] hover:underline">Privacy & Terms</Link>
          <Link href="/cookie-policy" className="hover:text-[#0A66C2] hover:underline">Ad Choices</Link>
          <Link href="/marketing" className="hover:text-[#0A66C2] hover:underline">Advertising</Link>
          <Link href="/talent" className="hover:text-[#0A66C2] hover:underline">Business Services</Link>
        </div>
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 leading-relaxed">
          <Link href="/careers" className="hover:text-[#0A66C2] hover:underline">Careers</Link>
          <Link href="/press" className="hover:text-[#0A66C2] hover:underline">Press</Link>
          <Link href="/blog" className="hover:text-[#0A66C2] hover:underline">Blog</Link>
        </div>
        <div className="pt-2 flex items-center justify-center gap-1.5 text-slate-500">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-[#0a66c2] text-[6px] font-black text-white">
            MX
          </span>
          <span className="font-semibold text-[#0A66C2]">MXLinkin</span>
          <span>Corporation © {currentYear}</span>
        </div>
      </footer>
    )
  }

  return (
    <footer className={`mt-auto w-full border-t border-[#ece7dd] bg-[#f4f2ee]/80 py-8 text-slate-700 sm:py-10 ${className}`}>
      <div className="mx-auto max-w-[1128px] px-4 sm:px-6 lg:px-8">
        {/* Top Branding & Introduction */}
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0a66c2] text-sm font-bold tracking-tight text-white shadow-xs transition-transform group-hover:scale-105">
              MX
            </span>
            <span className="text-xl font-bold tracking-tight text-[#0a66c2]">
              MXLinkin
            </span>
          </Link>
          <p className="mt-2 max-w-xl text-xs text-slate-600 sm:text-sm leading-relaxed">
            The professional network, reworked with a richer product shell. Explore hiring, learning, creator tools, live formats, and network intelligence from one consistent workspace.
          </p>
        </div>

        {/* Four Columns: Company, Resources, Solutions, Legal */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:grid-cols-4">
          {/* Company */}
          <div>
            <h3 className="mb-3.5 text-sm font-bold text-slate-900 tracking-tight">Company</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/about" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  About
                </Link>
              </li>
              <li>
                <Link href="/careers" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Careers
                </Link>
              </li>
              <li>
                <Link href="/press" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Press
                </Link>
              </li>
              <li>
                <Link href="/blog" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="mb-3.5 text-sm font-bold text-slate-900 tracking-tight">Resources</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/help" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Help Center
                </Link>
              </li>
              <li>
                <Link href="/safety" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Safety Center
                </Link>
              </li>
              <li>
                <Link href="/community" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Community Guidelines
                </Link>
              </li>
              <li>
                <Link href="/communities" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Communities
                </Link>
              </li>
              <li>
                <Link href="/pulse" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Pulse
                </Link>
              </li>
              <li>
                <Link href="/transparency" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Transparency
                </Link>
              </li>
            </ul>
          </div>

          {/* Solutions */}
          <div>
            <h3 className="mb-3.5 text-sm font-bold text-slate-900 tracking-tight">Solutions</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/talent" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Talent Solutions
                </Link>
              </li>
              <li>
                <Link href="/marketing" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Marketing Solutions
                </Link>
              </li>
              <li>
                <Link href="/sales" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Sales Solutions
                </Link>
              </li>
              <li>
                <Link href="/learning" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Learning Solutions
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="mb-3.5 text-sm font-bold text-slate-900 tracking-tight">Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/privacy" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/copyright" className="block py-0.5 text-xs text-slate-600 transition-colors hover:text-[#0a66c2] hover:underline sm:text-sm">
                  Copyright Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section - Copyright & Legal / Language */}
        <div className="mt-10 border-t border-slate-200/90 pt-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Link href="/" className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#0a66c2] text-[7px] font-black text-white">
                  MX
                </span>
                <span className="text-[#0a66c2]">MXLinkin</span>
              </Link>
              <span className="text-slate-400">© {currentYear} MXLinkin. All rights reserved.</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <Link href="/accessibility" className="transition-colors hover:text-[#0a66c2] hover:underline">
                Accessibility
              </Link>
              <Link href="/settings" className="transition-colors hover:text-[#0a66c2] hover:underline">
                Settings
              </Link>
              <div className="relative inline-block">
                <select
                  aria-label="Language selection"
                  className="cursor-pointer rounded-full border border-slate-300 bg-white/90 px-3 py-1 text-xs text-slate-700 transition-colors hover:border-slate-400 focus:border-[#0a66c2] focus:outline-none"
                >
                  <option>English</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
export default Footer
