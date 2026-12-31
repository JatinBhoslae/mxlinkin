'use client'
// QA remediation: profile validation feedback and suggestions.
import { profileFieldErrors } from '@/lib/qa-validation'
import { ProfileSuggestions } from '@/components/ProfileSuggestions'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { X, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { Modal } from '@/components/ui/Modal'
import { useProfileImages } from '@/contexts/ProfileImagesContext'

interface EditProfileData {
  name: string
  headline: string
  pronouns: string
  about: string
  location: string
  industry: string
  currentPosition: string
  company: string
  website: string
  contactEmail: string
  contactPhone: string
  instantMessaging: string
  address: string
  city: string
  state: string
  country: string
  zipCode: string
  birthday: string
  services: string[]
  email: string
  photoUrl?: string
  bannerKey?: string
  openToWork: boolean
  openToWorkJobTypes: string[]
  openToWorkRemote: boolean | null
  openToWorkRoles: string[]
  openToWorkLocations: string[]
}

// QA remediation (ProfileEditClient): profile validation feedback and suggestions.
export default function ProfileEditClient() {
  const router = useRouter()
  const { update: updateSession, data: session } = useSession()
  const { syncProfileImages } = useProfileImages()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string,string>>({})
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [bannerPreview, setBannerPreview] = useState<string | null>(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)
  const [showDiscardModal, setShowDiscardModal] = useState(false)

  const [formData, setFormData] = useState<EditProfileData>({
    name: '',
    headline: '',
    pronouns: '',
    about: '',
    location: '',
    industry: '',
    currentPosition: '',
    company: '',
    website: '',
    contactEmail: '',
    contactPhone: '',
    instantMessaging: '',
    address: '',
    city: '',
    state: '',
    country: '',
    zipCode: '',
    birthday: '',
    services: [],
    email: '',
    photoUrl: '',
    bannerKey: '',
    openToWork: false,
    openToWorkJobTypes: [],
    openToWorkRemote: null,
    openToWorkRoles: [],
    openToWorkLocations: [],
  })

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const [profileRes, openToWorkRes] = await Promise.all([
        fetch('/api/profile', { cache: 'no-store' }),
        fetch('/api/profile/open-to-work')
      ])
      
      if (!profileRes.ok) throw new Error('Failed to fetch profile')
      
      const profileData = await profileRes.json()
      const openToWorkData = openToWorkRes.ok ? await openToWorkRes.json() : {}

      const { user, profile } = profileData

      setFormData({
        name: user?.name || '',
        headline: profile?.headline || '',
        pronouns: profile?.pronouns || '',
        about: profile?.about || '',
        location: profile?.location || '',
        industry: profile?.industry || '',
        currentPosition: profile?.currentPosition || '',
        company: profile?.company || '',
        website: profile?.website || '',
        contactEmail: profile?.contactEmail || '',
        contactPhone: profile?.contactPhone || '',
        instantMessaging: profile?.instantMessaging || '',
        address: profile?.address || '',
        city: profile?.city || '',
        state: profile?.state || '',
        country: profile?.country || '',
        zipCode: profile?.zipCode || '',
        birthday: profile?.birthday ? new Date(profile.birthday).toISOString().slice(0, 10) : '',
        services: Array.isArray(profile?.services) ? profile.services : [],
        email: user?.email || '',
        photoUrl: user?.image || profile?.photoUrl || '',
        bannerKey: profile?.bannerKey || '',
        openToWork: openToWorkData.openToWork || false,
        openToWorkJobTypes: openToWorkData.openToWorkJobTypes || [],
        openToWorkRemote: openToWorkData.openToWorkRemote ?? null,
        openToWorkRoles: openToWorkData.openToWorkRoles || [],
        openToWorkLocations: openToWorkData.openToWorkLocations || [],
      })

      if (user?.image || profile?.photoUrl) {
        setImagePreview(user?.image || profile?.photoUrl)
      }
      if (profile?.bannerKey) {
        setBannerPreview(profile.bannerKey)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploadingPhoto(true)
      setError(null)

      const uploadData = new FormData()
      uploadData.append('file', file)

      const response = await fetch('/api/upload/profile-image', {
        method: 'POST',
        body: uploadData,
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload profile photo')
      }

      setImagePreview(data.imageUrl)
      syncProfileImages({ userId: session?.user?.id || '', photoUrl: data.imageUrl })
      setFormData(prev => ({
        ...prev,
        photoUrl: data.imageUrl,
      }))
      await updateSession()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload profile photo')
    } finally {
      setUploadingPhoto(false)
      e.target.value = ''
    }
  }

  const handleBannerChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploadingBanner(true)
      setError(null)

      const formDataUpload = new FormData()
      formDataUpload.append('file', file)

      const response = await fetch('/api/upload/cover-image', {
        method: 'POST',
        body: formDataUpload,
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload cover image')
      }

      setBannerPreview(data.imageUrl)
      syncProfileImages({ userId: session?.user?.id || '', bannerUrl: data.imageUrl })
      setFormData(prev => ({
        ...prev,
        bannerKey: data.imageUrl,
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload cover image')
    } finally {
      setUploadingBanner(false)
      e.target.value = ''
    }
  }

  // QA: show actionable field errors inline and move focus to the first invalid field.
  const revealErrors = (errors: Record<string,string>) => {
    setFieldErrors(errors)
    requestAnimationFrame(() => { const input = document.getElementsByName(Object.keys(errors)[0])[0]; input?.scrollIntoView({block:"center"}); input?.focus() })
  }
  // QA remediation (handleSave): profile validation feedback and suggestions.
  const handleSave = async () => {
    const errors = profileFieldErrors(formData)
    setFieldErrors({})
    setError(null)
    if (Object.keys(errors).length) { revealErrors(errors); return }
    try {
      setSaving(true)
      setError(null)

      // Save profile data
      const profileResponse = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          headline: formData.headline,
          pronouns: formData.pronouns,
          about: formData.about,
          location: formData.location,
          industry: formData.industry,
          currentPosition: formData.currentPosition,
          company: formData.company,
          website: formData.website,
          contactEmail: formData.contactEmail,
          contactPhone: formData.contactPhone,
          instantMessaging: formData.instantMessaging,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          country: formData.country,
          zipCode: formData.zipCode,
          birthday: formData.birthday || null,
          services: formData.services,
          photoUrl: imagePreview,
          bannerKey: formData.bannerKey,
        }),
      })

      if (!profileResponse.ok) {
        const data = await profileResponse.json()
        if (data.fieldErrors) { revealErrors(data.fieldErrors); return }
        throw new Error(data.error || 'Failed to save profile')
      }

      const savedProfile = await profileResponse.json()
      if (savedProfile.imageSync) {
        syncProfileImages(savedProfile.imageSync)
      }

      await updateSession()

      // Save open to work data
      await fetch('/api/profile/open-to-work', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          openToWork: formData.openToWork,
          openToWorkJobTypes: formData.openToWorkJobTypes,
          openToWorkRemote: formData.openToWorkRemote,
          openToWorkRoles: formData.openToWorkRoles,
          openToWorkLocations: formData.openToWorkLocations,
        }),
      })

      router.push('/profile')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile')
      window.scrollTo({top:0,behavior:'smooth'})
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setShowDiscardModal(true)
  }

  if (loading) {
    return (
      <main className="bg-[#f3f2ef] min-h-screen py-6 sm:py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl border border-gray-200 p-8 sm:p-12 text-center shadow-xs">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0a66c2] mx-auto"></div>
            <p className="text-gray-600 mt-4 text-sm font-medium">Loading profile...</p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="bg-[#f3f2ef] min-h-screen py-6 sm:py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Edit Profile</h1>
          <button
            onClick={handleCancel}
            className="p-2 text-gray-600 hover:bg-gray-200/60 rounded-full transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={24} />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-sm font-medium text-red-700">{error}</p>
          </div>
        )}

        {/* Edit Form */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs">
          <div className="relative h-32 sm:h-36 overflow-hidden bg-gradient-to-r from-[#0a66c2] via-blue-700 to-indigo-800">
            {bannerPreview && (
              <Image
                src={bannerPreview}
                alt="Profile cover preview"
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
              />
            )}
            <label
              htmlFor="cover"
              className="absolute top-3 right-3 px-3 py-2 rounded-lg bg-white/95 text-gray-800 text-sm font-semibold shadow-sm cursor-pointer hover:bg-white"
            >
              {uploadingBanner ? 'Uploading...' : bannerPreview ? 'Change cover' : 'Upload cover'}
            </label>
            <input
              id="cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleBannerChange}
              disabled={uploadingBanner}
              className="hidden"
            />
          </div>

          <div className="px-4 sm:px-8 pb-6 sm:pb-8">
            {/* Profile Photo Section */}
            <div className="mt-6 mb-8">
              <label className="block text-sm font-semibold text-gray-900 mb-4">
                Profile Photo
              </label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-blue-400 to-blue-700 text-white flex items-center justify-center text-4xl sm:text-5xl font-bold border-4 border-white shadow-sm overflow-hidden flex-shrink-0">
                  {imagePreview ? (
                    <Image
                      src={imagePreview}
                      alt="Profile preview"
                      width={128}
                      height={128}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(formData.name || 'U').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="photo"
                    className="block px-6 py-2 bg-blue-700 text-white font-semibold rounded-full hover:bg-blue-800 transition-colors cursor-pointer text-center"
                  >
                    Upload Photo
                  </label>
                  <input
                    id="photo"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    disabled={uploadingPhoto}
                    className="hidden"
                  />
                  <p className="text-xs text-gray-600 mt-2">
                    {uploadingPhoto ? 'Uploading...' : 'JPG or PNG, max 5MB'}
                  </p>
                </div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-6 border-t border-gray-200 pt-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                  placeholder="Your name"
                />
              </div>

              {/* Headline */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Professional Headline
                </label>
                <input
                  type="text"
                  name="headline"
                  value={formData.headline}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                  placeholder="e.g. Senior Software Engineer at Google"
                  maxLength={220}
                />
                <p className="text-xs text-gray-600 mt-1">
                  {formData.headline.length}/220
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Pronouns
                </label>
                <input
                  type="text"
                  name="pronouns"
                  value={formData.pronouns}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                  placeholder="e.g. he/him, she/her, they/them"
                />
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Location
                </label>
                <input
                  type="text"
                  name="location" list="profile-location"
                  value={formData.location}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                  placeholder="City, Country"
                />
                <ProfileSuggestions kind="location" id="profile-location" query={formData.location} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Industry
                  </label>
                  <input
                    type="text"
                    name="industry"
                    value={formData.industry}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="Technology, Finance, Healthcare"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Current Position
                  </label>
                  <input
                    type="text"
                    name="currentPosition"
                    value={formData.currentPosition}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="Senior Software Engineer"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Company
                  </label>
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="Company name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Website
                  </label>
                  <input
                    type="url"
                    name="website"
                    aria-invalid={Boolean(fieldErrors.website)}
                    aria-describedby="website-error"
                    value={formData.website}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="https://yourwebsite.com"
                  />
                  {fieldErrors.website && <p id="website-error" role="alert" className="text-red-700 text-sm mt-1">{fieldErrors.website}</p>}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    name="contactEmail"
                    value={formData.contactEmail}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="contact@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    name="contactPhone"
                    aria-invalid={Boolean(fieldErrors.contactPhone)}
                    aria-describedby="contactPhone-error"
                    value={formData.contactPhone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="+1 (555) 123-4567"
                  />
                  {fieldErrors.contactPhone && <p id="contactPhone-error" role="alert" className="text-red-700 text-sm mt-1">{fieldErrors.contactPhone}</p>}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Instant Messaging
                  </label>
                  <input
                    type="text"
                    name="instantMessaging"
                    value={formData.instantMessaging}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="Skype, Telegram, WhatsApp"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Birthday
                  </label>
                  <input
                    type="date"
                    name="birthday"
                    aria-invalid={Boolean(fieldErrors.birthday)}
                    aria-describedby="birthday-error"
                    value={formData.birthday}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                  />
                  {fieldErrors.birthday && <p id="birthday-error" role="alert" className="text-red-700 text-sm mt-1">{fieldErrors.birthday}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Services (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.services.join(', ')}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    services: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                  }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                  placeholder="Mentoring, Consulting, Fractional CTO"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="Street address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="City"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">State</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="State"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="Country"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">ZIP Code</label>
                  <input
                    type="text"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                    placeholder="ZIP / Postal code"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  disabled
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                />
                <p className="text-xs text-gray-600 mt-1">
                  Email cannot be changed
                </p>
              </div>

              {/* About */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  About
                </label>
                <textarea
                  name="about"
                  value={formData.about}
                  onChange={handleInputChange}
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent resize-none"
                  placeholder="Tell people about your professional background, interests, and goals..."
                  maxLength={2600}
                />
                <p className="text-xs text-gray-600 mt-1">
                  {formData.about.length}/2600
                </p>
              </div>

              {/* Open to Work Section */}
              <div className="border-t border-gray-200 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-semibold text-gray-900">
                    Open to Work
                  </label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.openToWork}
                      onChange={(e) => setFormData(prev => ({ ...prev, openToWork: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                
                {formData.openToWork && (
                  <div className="space-y-4 mt-4">
                    {/* Job Types */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Job Types (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={formData.openToWorkJobTypes.join(', ')}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          openToWorkJobTypes: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                        placeholder="Full-time, Part-time, Contract"
                      />
                    </div>

                    {/* Remote Preference */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Remote Work
                      </label>
                      <select
                        value={formData.openToWorkRemote === null ? '' : formData.openToWorkRemote.toString()}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          openToWorkRemote: e.target.value === '' ? null : e.target.value === 'true'
                        }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                      >
                        <option value="">No preference</option>
                        <option value="true">Remote only</option>
                        <option value="false">On-site only</option>
                      </select>
                    </div>

                    {/* Roles */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Desired Roles (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={formData.openToWorkRoles.join(', ')}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          openToWorkRoles: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                        placeholder="Software Engineer, Product Manager, Designer"
                      />
                    </div>

                    {/* Locations */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Locations (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={formData.openToWorkLocations.join(', ')}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          openToWorkLocations: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-transparent"
                        placeholder="San Francisco, New York, London"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="border-t border-gray-200 mt-8 pt-6 flex gap-3 justify-end">
              <button
                onClick={handleCancel}
                className="px-6 py-2 border border-gray-300 text-gray-700 font-semibold rounded-full hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || uploadingPhoto || uploadingBanner}
                className="px-6 py-2 bg-blue-700 text-white font-semibold rounded-full hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving && <Loader2 size={18} className="animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showDiscardModal}
        onClose={() => setShowDiscardModal(false)}
        title="Discard changes?"
      >
        <p className="text-sm text-gray-600 mb-6">
          You have unsaved edits. Are you sure you want to leave this page?
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowDiscardModal(false)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Keep Editing
          </button>
          <button
            onClick={() => {
              setShowDiscardModal(false)
              router.push('/profile')
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Discard
          </button>
        </div>
      </Modal>
    </main>
  )
}
