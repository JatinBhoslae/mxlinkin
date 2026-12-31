'use client'

// QA remediation: company records, real posts/jobs/people and image handling.
import { uploadCompanyImage } from '@/lib/company-image-upload'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  Globe2,
  MapPin,
  Plus,
  Users,
  X
} from 'lucide-react'

const inputClassName =
  'w-full rounded-md border border-gray-400 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-500 hover:border-gray-600 focus:border-[#0a66c2] focus:ring-2 focus:ring-[#0a66c2]/20'

const labelClassName = 'mb-1.5 block text-sm font-semibold text-gray-800'

// QA remediation (CreateCompanyPage): company records, real posts/jobs/people and image handling.
export default function CreateCompanyPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    tagline: '',
    description: '',
    industry: '',
    companySize: '',
    location: '',
    headquarters: '',
    founded: '',
    website: '',
    logoUrl: '',
    bannerUrl: '',
    specialties: [] as string[]
  })

  const [specialtyInput, setSpecialtyInput] = useState('')

  const companySizes = [
    '1-10',
    '11-50',
    '51-200',
    '201-500',
    '501-1000',
    '1001-5000',
    '5001-10000',
    '10001+'
  ]

  const industries = [
    'Information Technology & Services',
    'Financial Services',
    'Healthcare',
    'Education',
    'Retail',
    'Manufacturing',
    'Consulting',
    'Real Estate',
    'Marketing & Advertising',
    'Media & Communications',
    'Other'
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        const { company } = await response.json()
        router.push(`/companies/${company.id}`)
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to create company')
      }
    } catch {
      setError('An error occurred while creating the company')
    } finally {
      setLoading(false)
    }
  }

  const addSpecialty = () => {
    const specialty = specialtyInput.trim()
    if (specialty && !formData.specialties.includes(specialty)) {
      setFormData((current) => ({
        ...current,
        specialties: [...current.specialties, specialty]
      }))
      setSpecialtyInput('')
    }
  }

  const removeSpecialty = (specialty: string) => {
    setFormData((current) => ({
      ...current,
      specialties: current.specialties.filter((item) => item !== specialty)
    }))
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        <Header />
        <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f3ff] text-[#0a66c2]">
            <Building2 className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-semibold text-gray-900">Sign in to create a company page</h1>
          <p className="mt-2 text-sm text-gray-600">
            Build your organization&apos;s presence and help people learn about your company.
          </p>
          <Link
            href="/auth/signin"
            className="mt-6 rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182]"
          >
            Sign in
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-10">
        <Link
          href="/companies"
          className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-[#0a66c2]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to companies
        </Link>

        <div className="mb-7">
          <p className="text-sm font-semibold text-[#0a66c2]">COMPANY PAGES</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
            Create a company page
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
            Connect your organization with the professional community. Add a few details to get
            your page started.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-5 py-5 sm:px-7">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f3ff] text-[#0a66c2]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">Company identity</h2>
                    <p className="mt-1 text-sm leading-5 text-gray-600">
                      Start with the name and introduction people will see first.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-5 px-5 py-6 sm:px-7">
                <div>
                  <label htmlFor="company-name" className={labelClassName}>
                    Company name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={inputClassName}
                    placeholder="Enter your company name"
                  />
                </div>

                <div>
                  <label htmlFor="company-tagline" className={labelClassName}>
                    Tagline
                  </label>
                  <input
                    id="company-tagline"
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    className={inputClassName}
                    placeholder="A short phrase that describes what you do"
                  />
                </div>

                <div>
                  <label htmlFor="company-description" className={labelClassName}>
                    About
                  </label>
                  <textarea
                    id="company-description"
                    rows={5}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className={`${inputClassName} resize-y`}
                    placeholder="Share your mission, what you do, and what makes your company unique."
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="company-logo" className={labelClassName}>
                      Logo URL
                    </label>
                    <input
                      id="company-logo"
                      type="text"
                      value={formData.logoUrl}
                      onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                      className={inputClassName}
                      placeholder="https://example.com/logo.png"
                    />
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" aria-label="Upload logo" className="mt-2 text-sm" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try { const url = await uploadCompanyImage(file); setFormData(prev => ({ ...prev, logoUrl: url })) } catch (error) { setError(error instanceof Error ? error.message : 'Upload failed') } } } />
                  </div>
                  <div>
                    <label htmlFor="company-banner" className={labelClassName}>
                      Cover image URL
                    </label>
                    <input
                      id="company-banner"
                      type="text"
                      value={formData.bannerUrl}
                      onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
                      className={inputClassName}
                      placeholder="https://example.com/cover.jpg"
                    />
                    <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" aria-label="Upload banner" className="mt-2 text-sm" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try { const url = await uploadCompanyImage(file); setFormData(prev => ({ ...prev, bannerUrl: url })) } catch (error) { setError(error instanceof Error ? error.message : 'Upload failed') } } } />
                  </div>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-5 py-5 sm:px-7">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f3ff] text-[#0a66c2]">
                    <Globe2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">Company details</h2>
                    <p className="mt-1 text-sm leading-5 text-gray-600">
                      Help people understand your organization and where to find you.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-7">
                <div>
                  <label htmlFor="company-industry" className={labelClassName}>
                    Industry
                  </label>
                  <select
                    id="company-industry"
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className={inputClassName}
                  >
                    <option value="">Select an industry</option>
                    {industries.map((industry) => (
                      <option key={industry} value={industry}>
                        {industry}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="company-size" className={labelClassName}>
                    Company size
                  </label>
                  <select
                    id="company-size"
                    value={formData.companySize}
                    onChange={(e) => setFormData({ ...formData, companySize: e.target.value })}
                    className={inputClassName}
                  >
                    <option value="">Select company size</option>
                    {companySizes.map((size) => (
                      <option key={size} value={size}>
                        {size} employees
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="company-location" className={labelClassName}>
                    Location
                  </label>
                  <input
                    id="company-location"
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className={inputClassName}
                    placeholder="City, State or Region"
                  />
                </div>

                <div>
                  <label htmlFor="company-headquarters" className={labelClassName}>
                    Headquarters
                  </label>
                  <input
                    id="company-headquarters"
                    type="text"
                    value={formData.headquarters}
                    onChange={(e) => setFormData({ ...formData, headquarters: e.target.value })}
                    className={inputClassName}
                    placeholder="City, State or Region"
                  />
                </div>

                <div>
                  <label htmlFor="company-founded" className={labelClassName}>
                    Founded
                  </label>
                  <input
                    id="company-founded"
                    type="text"
                    value={formData.founded}
                    onChange={(e) => setFormData({ ...formData, founded: e.target.value })}
                    className={inputClassName}
                    placeholder="Year"
                  />
                </div>

                <div>
                  <label htmlFor="company-website" className={labelClassName}>
                    Website
                  </label>
                  <input
                    id="company-website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className={inputClassName}
                    placeholder="https://example.com"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-gray-200 bg-white px-5 py-6 shadow-sm sm:px-7">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f3ff] text-[#0a66c2]">
                  <BriefcaseBusiness className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-gray-900">Specialties</h2>
                  <p className="mt-1 text-sm leading-5 text-gray-600">
                    Add keywords that describe your products, services, or expertise.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={specialtyInput}
                  onChange={(e) => setSpecialtyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSpecialty()
                    }
                  }}
                  className={inputClassName}
                  placeholder="For example, Cloud Computing"
                  aria-label="Add a company specialty"
                />
                <button
                  type="button"
                  onClick={addSpecialty}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#0a66c2] px-5 py-2.5 text-sm font-semibold text-[#0a66c2] transition hover:bg-[#e8f3ff]"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>

              {formData.specialties.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {formData.specialties.map((specialty) => (
                    <li
                      key={specialty}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f3ff] py-1 pl-3 pr-1 text-sm font-medium text-[#004182]"
                    >
                      {specialty}
                      <button
                        type="button"
                        onClick={() => removeSpecialty(specialty)}
                        aria-label={`Remove ${specialty}`}
                        className="rounded-full p-1 transition hover:bg-[#d0e8ff]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="flex flex-col-reverse gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-gray-500">
                You can edit your company page details at any time.
              </p>
              <div className="flex items-center justify-end gap-3">
                <Link
                  href="/companies"
                  className="rounded-full px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Creating page…' : 'Create page'}
                </button>
              </div>
            </div>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div
                className="h-24 bg-cover bg-center"
                style={{
                  backgroundImage: formData.bannerUrl
                    ? `linear-gradient(rgba(15, 23, 42, .08), rgba(15, 23, 42, .08)), url("${formData.bannerUrl}")`
                    : 'linear-gradient(120deg, #dceeff 0%, #a6d4ff 48%, #e8f3ff 100%)'
                }}
              />
              <div className="px-5 pb-5">
                <div className="-mt-8 flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                  {formData.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formData.logoUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-7 w-7 text-[#0a66c2]" />
                  )}
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Page preview
                </p>
                <h2 className="mt-1 break-words text-lg font-semibold leading-6 text-gray-900">
                  {formData.name || 'Your company name'}
                </h2>
                <p className="mt-1 line-clamp-3 min-h-5 text-sm leading-5 text-gray-600">
                  {formData.tagline || 'Your company tagline will appear here'}
                </p>

                <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm text-gray-600">
                  {formData.industry && (
                    <p className="flex items-center gap-2">
                      <BriefcaseBusiness className="h-4 w-4 shrink-0 text-gray-500" />
                      <span>{formData.industry}</span>
                    </p>
                  )}
                  {formData.location && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-gray-500" />
                      <span>{formData.location}</span>
                    </p>
                  )}
                  {formData.companySize && (
                    <p className="flex items-center gap-2">
                      <Users className="h-4 w-4 shrink-0 text-gray-500" />
                      <span>{formData.companySize} employees</span>
                    </p>
                  )}
                  {formData.founded && (
                    <p className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 shrink-0 text-gray-500" />
                      <span>Founded {formData.founded}</span>
                    </p>
                  )}
                  {formData.website && (
                    <p className="flex items-center gap-2 break-all text-[#0a66c2]">
                      <Globe2 className="h-4 w-4 shrink-0" />
                      <span>{formData.website}</span>
                    </p>
                  )}
                </div>

                {formData.specialties.length > 0 && (
                  <div className="mt-4 border-t border-gray-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Specialties
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {formData.specialties.slice(0, 4).map((specialty) => (
                        <span
                          key={specialty}
                          className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700"
                        >
                          {specialty}
                        </span>
                      ))}
                      {formData.specialties.length > 4 && (
                        <span className="px-1 py-1 text-xs text-gray-500">
                          +{formData.specialties.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-gray-200 pt-4 text-sm font-semibold text-[#0a66c2]">
                  <span>Preview updates as you fill out the form</span>
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-gray-900">A strong page starts here</h2>
              <ul className="mt-3 space-y-3 text-sm text-gray-600">
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a66c2]" />
                  <span>Use your official company name and logo.</span>
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a66c2]" />
                  <span>Write a clear introduction about what you do.</span>
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a66c2]" />
                  <span>Add specialties to help people discover your page.</span>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </main>
    </div>
  )
}
