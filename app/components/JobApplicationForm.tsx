'use client'

import React, { useState } from 'react'
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import { validateApplicationData } from '@/lib/jobs-utils'

interface JobApplicationFormProps {
  jobId: string
  jobTitle: string
  company: string
  onSuccess?: () => void
}

export default function JobApplicationForm({
  jobId,
  jobTitle,
  company,
  onSuccess
}: JobApplicationFormProps) {
  const [formData, setFormData] = useState({
    coverLetter: '',
    resume: null as File | null,
    linkedinUrl: '',
    portfolio: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setValidationErrors([])
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB')
        return
      }
      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a PDF or Word document')
        return
      }
      setFormData(prev => ({ ...prev, resume: file }))
      setError('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setValidationErrors([])

    // Validate
    const validation = validateApplicationData({
      coverLetter: formData.coverLetter
    })

    if (!validation.isValid) {
      setValidationErrors(validation.errors)
      return
    }

    setLoading(true)

    try {
      const formPayload = new FormData()
      formPayload.append('coverLetter', formData.coverLetter)
      formPayload.append('linkedinUrl', formData.linkedinUrl)
      formPayload.append('portfolio', formData.portfolio)
      if (formData.resume) {
        formPayload.append('resume', formData.resume)
      }

      const res = await fetch(`/api/jobs/${jobId}/apply`, {
        method: 'POST',
        body: formPayload
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to submit application')
      }

      setSuccess(true)
      setFormData({
        coverLetter: '',
        resume: null,
        linkedinUrl: '',
        portfolio: ''
      })

      // Reset form
      if (e.target instanceof HTMLFormElement) {
        e.target.reset()
      }

      onSuccess?.()

      // Auto-hide success message after 5 seconds
      setTimeout(() => setSuccess(false), 5000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit application')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Apply for this job</h2>
        <p className="text-gray-600 mt-2">
          {jobTitle} at {company}
        </p>
      </div>

      {/* Error Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold text-red-900">Error</h3>
            <p className="text-red-800 text-sm mt-1">{error}</p>
          </div>
        </div>
      )}
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="font-semibold text-yellow-900 mb-2">Please correct the following:</h3>
          <ul className="space-y-1 text-sm text-yellow-800">
            {validationErrors.map((error, index) => (
              <li key={index} className="flex gap-2">
                <span>•</span>
                <span>{error}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex gap-3">
          <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold text-green-900">Application submitted!</h3>
            <p className="text-green-800 text-sm mt-1">
              The recruiter will review your application and get back to you soon.
            </p>
          </div>
        </div>
      )}
      {/* Cover Letter */}
      <div>
        <label htmlFor="coverLetter" className="block text-sm font-semibold text-gray-900 mb-2">
          Cover Letter
          <span className="text-red-600 ml-1">*</span>
        </label>
        <textarea
          id="coverLetter"
          name="coverLetter"
          value={formData.coverLetter}
          onChange={handleInputChange}
          placeholder="Tell the recruiter why you're interested in this position and what makes you a great fit..."
          rows={6}
          maxLength={2000}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        />
        <p className="text-xs text-gray-500 mt-1">
          {formData.coverLetter.length}/2000 characters
        </p>
      </div>

      {/* Resume */}
      <div>
        <label htmlFor="resume" className="block text-sm font-semibold text-gray-900 mb-2">
          Resume (PDF or Word)
        </label>
        <input
          type="file"
          id="resume"
          onChange={handleFileChange}
          accept=".pdf,.doc,.docx"
          className="block w-full text-sm text-gray-600
            file:mr-4 file:py-2 file:px-4
            file:border-0
            file:text-sm file:font-semibold
            file:bg-blue-50 file:text-blue-700
            hover:file:bg-blue-100
          "
        />
        {formData.resume && (
          <p className="text-sm text-green-600 mt-2">
            ✓ {formData.resume.name} ({(formData.resume.size / 1024).toFixed(1)}KB)
          </p>
        )}
        <p className="text-xs text-gray-500 mt-1">Max 5MB. If you don't have a resume, we'll use your MXLinkin profile.</p>
      </div>

      {/* MXLinkin URL */}
      <div>
        <label htmlFor="linkedinUrl" className="block text-sm font-semibold text-gray-900 mb-2">
          MXLinkin Profile URL
        </label>
        <input
          type="url"
          id="linkedinUrl"
          name="linkedinUrl"
          value={formData.linkedinUrl}
          onChange={handleInputChange}
          placeholder="https://mxlinkin.com/in/yourprofile"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Portfolio */}
      <div>
        <label htmlFor="portfolio" className="block text-sm font-semibold text-gray-900 mb-2">
          Portfolio / Personal Website
        </label>
        <input
          type="url"
          id="portfolio"
          name="portfolio"
          value={formData.portfolio}
          onChange={handleInputChange}
          placeholder="https://yourportfolio.com"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || success}
        className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2 ${
          loading || success
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
        }`}
      >
        {loading && <Loader2 size={20} className="animate-spin" />} {loading ? 'Submitting...' : success ? 'Application Submitted' : 'Submit Application'}
      </button>

      {/* Help text */}
      <p className="text-sm text-gray-600 text-center">
        By applying, you agree to share your profile with {company}
      </p>
    </form>
  )
}
