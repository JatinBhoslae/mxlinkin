'use client'

export const dynamic = 'force-dynamic'

// QA remediation: onboarding form actions, validation and saved profile data.
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { SKILLS, TOPICS } from '@/lib/profile-catalog'
import { ProfileSuggestions } from '@/components/ProfileSuggestions'
import {
  Mail, Briefcase, GraduationCap, Camera, Home
} from 'lucide-react'

interface OnboardingData {
  email: string
  verificationEmailSent: boolean
  name: string
  headline: string
  location: string
  profileImage?: string
  experience: Array<{
    title: string
    company: string
    startDate: string
    endDate: string
    current: boolean
  }>
  education: Array<{
    school: string
    degree: string
    field: string
    graduationYear: string
  }>
  skills: string[]
  interests: string[]
}

type OnboardingStep = 
  | 'welcome'
  | 'signup'
  | 'verify-email'
  | 'profile-basics'
  | 'profile-photo'
  | 'experience'
  | 'education'  
  | 'skills'
  | 'interests'
  | 'network'
  | 'complete'

// QA remediation (OnboardingPage): onboarding form actions, validation and saved profile data.
export default function OnboardingPage() {
  const [step, setStep] = useState<OnboardingStep>('welcome')
  const [data, setData] = useState<Partial<OnboardingData>>({
    experience: [],
    education: [],
    skills: [],
    interests: []
  })
  const [error, setError] = useState('')

  const updateData = (updates: Partial<OnboardingData>) => {
    setData(prev => ({ ...prev, ...updates }))
  }

  const nextStep = () => {
    const steps: OnboardingStep[] = [
      'welcome', 'signup', 'verify-email', 'profile-basics', 
      'profile-photo', 'experience', 'education', 'skills', 
      'interests', 'network', 'complete'
    ]
    const currentIndex = steps.indexOf(step)
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1])
    }
  }

  const prevStep = () => {
    const steps: OnboardingStep[] = [
      'welcome', 'signup', 'verify-email', 'profile-basics', 
      'profile-photo', 'experience', 'education', 'skills', 
      'interests', 'network', 'complete'
    ]
    const currentIndex = steps.indexOf(step)
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1])
    }
  }

  const skipStep = () => {
    nextStep()
  }

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between">
      <div>
        {/* MXLinkin Header */}
      <header className="border-b border-gray-200">
        <div className="max-w-[1128px] mx-auto px-6 py-4">
            <Link
              href="/"
              className="flex w-fit items-center gap-2"
              aria-label="MXLinkin home"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0a66c2] text-sm font-bold text-white shadow-sm">
                MX
              </span>
              <span className="text-xl font-bold tracking-tight text-[#0a66c2]">
                MXLinkin
              </span>
          </Link>
        </div>
      </header>

      <main className="max-w-[1128px] mx-auto px-6 py-8">
        {step === 'welcome' && (
          <WelcomeStep onNext={nextStep} />
        )}
        
        {step === 'signup' && (
          <SignupStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            setError={setError}
            error={error}
          />
        )}

        {step === 'verify-email' && (
          <VerifyEmailStep 
            email={data.email || ''}
            emailSent={data.verificationEmailSent === true}
            onNext={nextStep}
          />
        )}

        {step === 'profile-basics' && (
          <ProfileBasicsStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'profile-photo' && (
          <ProfilePhotoStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'experience' && (
          <ExperienceStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'education' && (
          <EducationStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'skills' && (
          <SkillsStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'interests' && (
          <InterestsStep 
            data={data}
            updateData={updateData}
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'network' && (
          <NetworkStep 
            onNext={nextStep}
            onBack={prevStep}
            onSkip={skipStep}
          />
        )}

        {step === 'complete' && (
          <CompleteStep data={data} />
        )}
      </main>
      </div>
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

// Individual step components
function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <div className="max-w-[600px] mx-auto text-center py-12">
      <h1 className="text-5xl font-light text-gray-900 mb-4">
        Welcome to your professional community
      </h1>
      <p className="text-xl text-gray-600 mb-8">
        Discover the right job or internship, connect and strengthen professional relationships,
        and learn the skills you need to succeed in your career.
      </p>
      <button
        onClick={onNext}
        className="bg-[#0a66c2] text-white px-8 py-3 rounded-full text-lg font-semibold hover:bg-[#004182] transition-colors"
      >
        Get started
      </button>
      <div className="mt-8 text-sm text-gray-500">
        Already have an account?{' '}
        <Link href="/auth/signin" className="text-[#0a66c2] font-semibold hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  )
}

function SignupStep({ 
  data, 
  updateData, 
  onNext, 
  onBack,
  setError,
  error 
}: { 
  data: Partial<OnboardingData>
  updateData: (updates: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
  setError: (error: string) => void
  error: string
}) {
  const [formData, setFormData] = useState({
    name: data.name || '',
    email: data.email || '',
    password: '',
    confirmPassword: ''
  })
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formData.name, email: formData.email, password: formData.password }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Account creation failed. Please try again.')
        return
      }
      updateData({
        name: result.user.name,
        email: result.user.email,
        verificationEmailSent: result.verificationEmailSent === true,
      })
      await signIn('credentials', {
        email: result.user.email,
        password: formData.password,
        redirect: false,
      }).catch(() => null)
      setFormData(values => ({ ...values, password: '', confirmPassword: '' }))
      onNext()
    } catch {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-[400px] mx-auto">
      <button
        onClick={onBack}
        className="text-gray-600 hover:text-gray-900 mb-6"
      >
        ← Back
      </button>
      
      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Make the most of your professional life
      </h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div>
          <label htmlFor="signup-name" className="block text-sm text-gray-700 mb-1">Full name</label>
          <input
            id="signup-name"
            autoComplete="name"
            value={formData.name}
            onChange={event => setFormData({ ...formData, name: event.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            maxLength={100}
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm text-gray-700 mb-1">
            Password (8+ characters)
          </label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm text-gray-700 mb-1">
            Confirm password
          </label>
          <input
            type="password"
            value={formData.confirmPassword}
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            required
            disabled={isLoading}
          />
        </div>

        <p className="text-xs text-gray-600 leading-relaxed">
          By clicking Agree & Join, you agree to the MXLinkin{' '}
          <Link href="/terms" className="text-[#0a66c2] hover:underline">User Agreement</Link>,{' '}
          <Link href="/privacy" className="text-[#0a66c2] hover:underline">Privacy Policy</Link>, and{' '}
          <Link href="/cookie-policy" className="text-[#0a66c2] hover:underline">Cookie Policy</Link>.
        </p>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-[#0a66c2] text-white py-3 rounded-full font-semibold hover:bg-[#004182] disabled:bg-gray-400 transition-colors"
        >
          {isLoading ? 'Creating account...' : 'Agree & Join'}
        </button>

        <div className="flex items-center gap-4 my-4">
          <div className="flex-1 h-px bg-gray-300"></div>
          <span className="text-sm text-gray-500">or</span>
          <div className="flex-1 h-px bg-gray-300"></div>
        </div>

        <button
          type="button"
          className="w-full border border-gray-400 text-gray-700 py-2.5 rounded-full font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>
      </form>

      <div className="text-center mt-6 text-sm text-gray-600">
        Already on MXLinkin?{' '}
        <Link href="/auth/signin" className="text-[#0a66c2] font-semibold hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  )
}

function VerifyEmailStep({ email, emailSent, onNext }: { email: string; emailSent: boolean; onNext: () => void }) {
  return (
    <div className="max-w-[500px] mx-auto text-center py-12">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <Mail className="w-8 h-8 text-green-600" />
      </div>
      <h1 className="text-3xl font-light text-gray-900 mb-4">
        {emailSent ? 'Check your email' : 'Your account was created'}
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        {emailSent ? <>We sent a verification link to <strong>{email}</strong>.</> :
          <>The verification email could not be sent to <strong>{email}</strong>.</>}
      </p>
      <button
        onClick={onNext}
        className="bg-[#0a66c2] text-white px-8 py-3 rounded-full font-semibold hover:bg-[#004182] transition-colors"
      >
        Continue setup
      </button>
    </div>
  )
}

// QA remediation (ProfileBasicsStep): onboarding form actions, validation and saved profile data.
function ProfileBasicsStep({ 
  data, 
  updateData, 
  onNext, 
  onBack, 
  onSkip 
}: { 
  data: Partial<OnboardingData>
  updateData: (updates: Partial<OnboardingData>) => void
  onNext: () => void
  onBack: () => void
  onSkip: () => void
}) {
  const [formData, setFormData] = useState({
    name: data.name || '',
    headline: data.headline || '',
    location: data.location || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateData(formData)
    onNext()
  }

  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 1 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '12.5%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Add your profile details
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        Let others get to know you better on MXLinkin
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Name*
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            required
            placeholder="John Doe"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Headline*
          </label>
          <input
            type="text"
            value={formData.headline}
            onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            required
            placeholder="Software Engineer at Company"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Location*
          </label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
            required
            placeholder="San Francisco, CA" list="onboarding-location"
          />
            <ProfileSuggestions kind="location" id="onboarding-location" query={formData.location} />
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onBack}
            className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50 transition-colors"
          >
            Back
          </button>
          <button
            type="submit"
            className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182] transition-colors"
          >
            Continue
          </button>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={onSkip}
            className="text-gray-600 hover:text-gray-900 underline"
          >
            Skip for now
          </button>
        </div>
      </form>
    </div>
  )
}

// QA remediation (ProfilePhotoStep): onboarding form actions, validation and saved profile data.
function ProfilePhotoStep({ data, updateData, onNext, onBack, onSkip }: ProfileStepProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function upload(file: File) {
    setBusy(true); setError('')
    try {
      const form = new FormData(); form.append('file', file)
      const res = await fetch('/api/upload/profile-image', { method: 'POST', body: form })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Upload failed')
      updateData({ profileImage: result.imageUrl })
    } catch (e) { setError(e instanceof Error ? e.message : 'Upload failed') }
    finally { setBusy(false) }
  }
  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 2 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '25%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Add a profile photo
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        Members with photos get more profile views
      </p>

      <div className="flex flex-col items-center">
        <div className="w-48 h-48 rounded-full bg-gray-200 border-4 border-gray-300 flex items-center justify-center mb-6">
          {data.profileImage ? <img src={data.profileImage} alt="Profile preview" className="w-full h-full rounded-full object-cover" /> : <Camera className="w-16 h-16 text-gray-400" />}
        </div>

        <label className="bg-[#0a66c2] text-white px-8 py-2.5 rounded-full cursor-pointer">
          {busy ? 'Uploading…' : 'Upload photo'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file) }} />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}

        <div className="flex gap-3 w-full mt-8">
          <button
            onClick={onBack} disabled={busy}
            className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50 transition-colors"
          >
            Back
          </button>
          <button
            onClick={onNext} disabled={busy}
            className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182] transition-colors"
          >
            Continue
          </button>
        </div>

        <div className="text-center mt-4">
          <button
            onClick={onSkip} disabled={busy}
            className="text-gray-600 hover:text-gray-900 underline"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  )
}

type NavigationProps = { onNext: () => void; onBack: () => void; onSkip: () => void }
type ProfileStepProps = NavigationProps & {
  data: Partial<OnboardingData>
  updateData: (updates: Partial<OnboardingData>) => void
}

// QA: allow editing a saved experience before completing onboarding.
function ExperienceStep({ data, updateData, onNext, onBack, onSkip }: ProfileStepProps) {
  const [showForm, setShowForm] = useState(false)
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    startDate: '',
    endDate: '',
    current: false
  })

  // QA remediation (addExperience): onboarding form actions, validation and saved profile data.
  const addExperience = () => {
    if (!formData.title.trim() || !formData.company.trim() || !formData.startDate || (!formData.current && (!formData.endDate || formData.endDate < formData.startDate))) { alert('Enter a title, company and valid employment dates.'); return }
    const experience = data.experience || []
    const entry = { ...formData, endDate: formData.current ? '' : formData.endDate }
    updateData({ experience: editIndex === null ? [...experience, entry] : experience.map((old, i) => i === editIndex ? entry : old) })
    setEditIndex(null)
    setFormData({
      title: '',
      company: '',
      startDate: '',
      endDate: '',
      current: false
    })
    setShowForm(false)
  }

  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 3 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '37.5%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Add your experience
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        Show your career journey and accomplishments
      </p>

      {!showForm ? (
        <div className="space-y-4">
          {(data.experience || []).map((exp, idx) => (
            <div key={idx} className="border border-gray-300 rounded p-4">
              <h3 className="font-semibold">{exp.title}</h3>
              <p className="text-gray-600">{exp.company}</p>
              <button className="text-blue-700 text-sm mr-4" onClick={() => { setEditIndex(idx); setFormData({...exp}); setShowForm(true) }}>Edit</button><button className="text-red-700 text-sm" onClick={() => updateData({ experience: (data.experience || []).filter((_, i) => i !== idx) })}>Remove</button>
            </div>
          ))}

          <button
            onClick={() => { setEditIndex(null); setFormData({title: "", company: "", startDate: "", endDate: "", current: false}); setShowForm(true) }}
            className="w-full border-2 border-dashed border-gray-300 rounded-lg py-8 text-gray-600 hover:border-[#0a66c2] hover:text-[#0a66c2] transition-colors flex items-center justify-center gap-2"
          >
            <Briefcase className="w-5 h-5" />
            Add experience
          </button>

          <div className="flex gap-3">
            <button
              onClick={onBack}
              className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50"
            >
              Back
            </button>
            <button
              onClick={onNext}
              className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182]"
            >
              Continue
            </button>
          </div>

          <div className="text-center">
            <button onClick={onSkip} className="text-gray-600 hover:text-gray-900 underline">
              Skip for now
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4 border border-gray-300 rounded p-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title*</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
              placeholder="Ex: Software Engineer" list="onboarding-title"
            />
            <ProfileSuggestions kind="title" id="onboarding-title" query={formData.title} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company*</label>
            <input
              type="text"
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
              placeholder="Ex: Microsoft" list="onboarding-company"
            />
            <ProfileSuggestions kind="company" id="onboarding-company" query={formData.company} />
          </div>

          <label className="block">Start date* <input type="date" value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} className="block border rounded p-2 w-full" /></label>
          <label className="block"><input type="checkbox" checked={formData.current} onChange={e => setFormData({ ...formData, current: e.target.checked, endDate: '' })} /> Current role</label>
          {!formData.current && <label className="block">End date* <input type="date" min={formData.startDate} value={formData.endDate} onChange={e => setFormData({ ...formData, endDate: e.target.value })} className="block border rounded p-2 w-full" /></label>}
          <div className="flex gap-3">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 border border-gray-400 text-gray-700 py-2 rounded-full hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={addExperience}
              className="flex-1 bg-[#0a66c2] text-white py-2 rounded-full hover:bg-[#004182]"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// QA: searchable education fields and edit-in-place for entries in onboarding state.
function EducationStep({ data, updateData, onNext, onBack, onSkip }: ProfileStepProps) {
  const [showForm, setShowForm] = useState(false)
  const [editIndex, setEditIndex] = useState<number | null>(null)
  const [form, setForm] = useState({ school: '', degree: '', field: '', graduationYear: '' })
  function add() {
    if (!form.school.trim() || !form.degree.trim() || (!/^\d{4}$/.test(form.graduationYear) || Number(form.graduationYear) < 1900 || Number(form.graduationYear) > new Date().getFullYear() + 15)) { alert('Enter school, degree and a four-digit graduation year.'); return }
    const entries = data.education || []
    updateData({ education: editIndex === null ? [...entries, form] : entries.map((old,i) => i === editIndex ? form : old) })
    setEditIndex(null)
    setForm({ school: '', degree: '', field: '', graduationYear: '' }); setShowForm(false)
  }
  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 4 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '50%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Add your education
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        Show your academic background
      </p>

      {(data.education || []).map((entry, index) => <div key={index} className="border rounded p-3 mb-2">{entry.school} — {entry.degree} <button className="text-blue-700 mx-3" onClick={() => { setEditIndex(index); setForm({...entry}); setShowForm(true) }}>Edit</button><button className="text-red-700" onClick={() => updateData({ education: (data.education || []).filter((_, i) => i !== index) })}>Remove</button></div>)}
      {showForm ? <div className="space-y-3 border rounded p-4">
        {(['school', 'degree', 'field', 'graduationYear'] as const).map(key => <label key={key} className="block capitalize">{key === "graduationYear" ? "Graduation year" : key === "field" ? "Field of study" : key}<input list={`edu-${key}`} className="block border border-gray-300 rounded p-2 w-full" value={form[key]} maxLength={key === 'graduationYear' ? 4 : 120} onChange={e => setForm({ ...form, [key]: e.target.value })} /><ProfileSuggestions kind={key === "graduationYear" ? "year" : key} id={`edu-${key}`} query={form[key]} /></label>)}
        <button onClick={add} className="bg-[#0a66c2] text-white rounded px-4 py-2">Save education</button> <button onClick={() => setShowForm(false)}>Cancel</button>
      </div> : <button onClick={() => { setEditIndex(null); setForm({school:"",degree:"",field:"",graduationYear:""}); setShowForm(true) }} className="w-full border-2 border-dashed rounded-lg py-8 flex items-center justify-center gap-2"><GraduationCap className="w-5 h-5" /> Add education</button>}

      <div className="flex gap-3 mt-6">
        <button
          onClick={onBack}
          className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50"
        >
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182]"
        >
          Continue
        </button>
      </div>

      <div className="text-center mt-4">
        <button onClick={onSkip} className="text-gray-600 hover:text-gray-900 underline">
          Skip for now
        </button>
      </div>
    </div>
  )
}

// QA: search the same validated skill catalogue used by the backend.
function SkillsStep({ data, updateData, onNext, onBack, onSkip }: ProfileStepProps) {
  const [query, setQuery] = useState('')
  const suggestedSkills = query.trim() ? SKILLS.filter(s => s.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 40) : [...new Set([...(data.skills || []), 'JavaScript', 'React', 'Node.js', 'TypeScript', 'Python', 'AWS'])]
  
  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 5 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '62.5%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Add your skills
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        Show your expertise and strengths
      </p>

      <div className="mb-4">
        <input aria-label="Search skills" placeholder="Search recognized skills" value={query} onChange={e => setQuery(e.target.value)} className="w-full border border-gray-300 rounded p-2 mb-3" />
        <p className="text-sm text-gray-700 mb-3">{suggestedSkills.length ? "Suggested skills" : "No matching skills"}</p>
        {query && <p className="text-sm mb-2">Selected: {(data.skills || []).join(", ") || "None"}</p>}
        <div className="flex flex-wrap gap-2">
          {suggestedSkills.map((skill) => (
            <button
              key={skill}
              onClick={() => {
                const skills = data.skills || []
                if (!skills.includes(skill) && skills.length >= 50) return
                updateData({ skills: skills.includes(skill) ? skills.filter(s => s !== skill) : [...skills, skill] })
              }}
              aria-pressed={(data.skills || []).includes(skill)}
              className={`px-4 py-2 border rounded-full ${(data.skills || []).includes(skill) ? 'bg-blue-100 border-blue-700 text-blue-900' : 'border-gray-300'}`}
            >
              {(data.skills || []).includes(skill) ? '✓' : '+'} {skill}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 mt-8">
        <button
          onClick={onBack}
          className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50"
        >
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182]"
        >
          Continue
        </button>
      </div>

      <div className="text-center mt-4">
        <button onClick={onSkip} className="text-gray-600 hover:text-gray-900 underline">
          Skip for now
        </button>
      </div>
    </div>
  )
}

// QA remediation (InterestsStep): onboarding form actions, validation and saved profile data.
function InterestsStep({ data, updateData, onNext, onBack, onSkip }: ProfileStepProps) {
  const [query, setQuery] = useState('')
  // QA: show a wider curated topic catalogue, not arbitrary free text.
  const topics = TOPICS
  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 6 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '75%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        What topics interest you?
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        We&apos;ll help you discover relevant content
      </p>
      <input aria-label="Search topics" placeholder="Search topics" className="w-full border rounded p-2 mb-3" value={query} onChange={e => setQuery(e.target.value)} />
      {/* QA: keep selected topics visible, but suggest only matching topics after typing. */}
      <p className="text-sm mb-2">Selected {(data.interests || []).length}/25</p>
      <div className="flex flex-wrap gap-2 mb-3">{(data.interests || []).map(topic => <button key={topic} type="button" className="rounded-full border border-blue-700 bg-blue-50 px-3 py-2" onClick={()=>updateData({interests:(data.interests || []).filter(t=>t!==topic)})}>{topic} ×</button>)}</div>
      {query.trim() && <div className="max-h-52 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2 space-y-1">{topics.filter(t=>t.toLowerCase().includes(query.trim().toLowerCase()) && !(data.interests || []).includes(t)).slice(0,12).map(topic=><button key={topic} type="button" className="block w-full text-left p-2 rounded hover:bg-blue-50 disabled:opacity-50" disabled={(data.interests || []).length>=25} onClick={()=>{updateData({interests:[...(data.interests || []),topic]});setQuery('')}}>+ {topic}</button>)}{!topics.some(t=>t.toLowerCase().includes(query.trim().toLowerCase()) && !(data.interests || []).includes(t))&&<p className="p-2 text-sm text-gray-500">No matching topics.</p>}</div>}


      <div className="flex gap-3 mt-8">
        <button
          onClick={onBack}
          className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50"
        >
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182]"
        >
          Continue
        </button>
      </div>

      <div className="text-center mt-4">
        <button onClick={onSkip} className="text-gray-600 hover:text-gray-900 underline">
          Skip for now
        </button>
      </div>
    </div>
  )
}

function NetworkStep({ onNext, onBack, onSkip }: NavigationProps) {
  return (
    <div className="max-w-[600px] mx-auto">
      <div className="mb-8">
        <div className="text-sm text-gray-500 mb-2">Step 7 of 8</div>
        <div className="w-full bg-gray-200 h-1 rounded-full">
          <div className="bg-[#0a66c2] h-1 rounded-full" style={{ width: '87.5%' }}></div>
        </div>
      </div>

      <h1 className="text-3xl font-light text-gray-900 mb-2">
        Grow your network
      </h1>
      <p className="text-lg text-gray-600 mb-8">
        Connect with people you may know
      </p>

      <div className="flex gap-3 mt-8">
        <button
          onClick={onBack}
          className="flex-1 border border-[#0a66c2] text-[#0a66c2] py-2.5 rounded-full font-semibold hover:bg-blue-50"
        >
          Back
        </button>
        <button
          onClick={onNext}
          className="flex-1 bg-[#0a66c2] text-white py-2.5 rounded-full font-semibold hover:bg-[#004182]"
        >
          Continue
        </button>
      </div>

      <div className="text-center mt-4">
        <button onClick={onSkip} className="text-gray-600 hover:text-gray-900 underline">
          Skip for now
        </button>
      </div>
    </div>
  )
}

function CompleteStep({ data }: { data: Partial<OnboardingData> }) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // QA remediation (finish): onboarding form actions, validation and saved profile data.
  async function finish() {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/profile/onboarding', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          name: data.name,
          headline: data.headline,
          location: data.location,
          skills: data.skills,
          experience: data.experience,
          education: data.education,
          interests: data.interests,
        }),
      })
      if (response.status === 401 || response.status === 403) {
        setError('Sign in with the account you just created in another tab, then retry here.')
        return
      }
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        setError(result?.error || 'Profile could not be saved. Please try again.')
        return
      }
      router.push('/feed')
    } catch {
      setError('Profile could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-[600px] mx-auto text-center py-12">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <Home className="w-10 h-10 text-green-600" />
      </div>
      <h1 className="text-4xl font-light text-gray-900 mb-4">
        Finish setting up your profile
      </h1>
      <p className="text-xl text-gray-600 mb-8">
        Welcome to MXLinkin. Start exploring your professional community.
      </p>
      <button
        onClick={finish}
        disabled={saving}
        className="bg-[#0a66c2] text-white px-10 py-3 rounded-full text-lg font-semibold hover:bg-[#004182] transition-colors"
      >
        {saving ? 'Saving…' : 'Save and go to feed'}
      </button>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    </div>
  )
}
