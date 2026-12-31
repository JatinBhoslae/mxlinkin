'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { 
  ArrowLeft, 
  Building2, 
  MapPin, 
  Briefcase, 
  DollarSign, 
  Calendar, 
  CheckCircle, 
  Clock, 
  FileText, 
  Video, 
  Phone,
  Mail,
  MessageSquare,
  Download,
  ExternalLink,
  AlertCircle,
  XCircle
} from 'lucide-react'

interface ApplicationStatus {
  status: 'applied' | 'reviewing' | 'interview-scheduled' | 'interview-completed' | 'rejected' | 'offer',
  timestamp: string
  note?: string
}

interface Interview {
  id: string,
  type: 'phone' | 'video' | 'onsite',
  scheduledDate: string,
  duration: number,
  interviewer: string,
  interviewerTitle: string,
  status: 'scheduled' | 'completed' | 'cancelled'
  meetingLink?: string
  notes?: string
}

interface Application {
  id: string,
  jobTitle: string,
  company: string,
  companyLogo: string,
  location: string,
  employmentType: string,
  salary: string,
  appliedDate: string,
  currentStatus: 'applied' | 'reviewing' | 'interview-scheduled' | 'interview-completed' | 'rejected' | 'offer',
  statusHistory: ApplicationStatus[],
  resumeUrl: string,
  coverLetterUrl: string,
  interviews: Interview[],
  recruiterName: string,
  recruiterEmail: string,
  recruiterPhone: string,
  jobDescription: string,
  requirements: string[],
  benefits: string[]
}

export default function ApplicationDetailPage() {
  const router = useRouter()
  const params = useParams()
  const applicationId = params?.id as string || ''
  const [application, setApplication] = useState<Application | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'interviews' | 'documents'>('overview')

  useEffect(() => {
    fetchApplication()
  }, [applicationId])

  const fetchApplication = async () => {
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setApplication({
      id: applicationId,
      jobTitle: 'Senior Software Engineer',
      company: 'Google',
      companyLogo: 'https://logo.clearbit.com/google.com',
      location: 'Mountain View, CA',
      employmentType: 'Full-time',
      salary: '$150,000 - $220,000',
      appliedDate: '2026-01-20',
      currentStatus: 'interview-scheduled',
      statusHistory: [
        {
          status: 'applied',
          timestamp: '2026-01-20T10:30:00Z',
          note: 'Application submitted successfully'
        }, {
          status: 'reviewing',
          timestamp: '2026-01-21T14:15:00Z',
          note: 'Your application is being reviewed by the hiring team'
        }, {
          status: 'interview-scheduled',
          timestamp: '2026-01-23T09:00:00Z',
          note: 'Phone screening scheduled'
        }
      ],
      resumeUrl: '#',
      coverLetterUrl: '#',
      interviews: [
        {
          id: '1',
          type: 'phone',
          scheduledDate: '2026-02-02T14:00:00Z',
          duration: 30,
          interviewer: 'Sarah Johnson',
          interviewerTitle: 'Senior Engineering Manager',
          status: 'scheduled',
          meetingLink: 'https://meet.google.com/abc-defg-hij'
        }, {
          id: '2',
          type: 'video',
          scheduledDate: '2026-02-05T10:00:00Z',
          duration: 60,
          interviewer: 'Michael Chen',
          interviewerTitle: 'Staff Software Engineer',
          status: 'scheduled',
          meetingLink: 'https://meet.google.com/xyz-abcd-efg',
          notes: 'Technical coding interview - focus on algorithms and system design'
        }
      ],
      recruiterName: 'Emily Rodriguez',
      recruiterEmail: 'emily.rodriguez@google.com',
      recruiterPhone: '+1 (650) 253-0000',
      jobDescription: 'We are looking for a Senior Software Engineer to join our team working on cutting-edge distributed systems. You will design, develop, and maintain large-scale applications that impact millions of users globally.',
      requirements: [
        '5+ years of software engineering experience',
        'Strong proficiency in Java, Python, or Go',
        'Experience with distributed systems and microservices',
        'Knowledge of cloud platforms (GCP, AWS, or Azure)',
        'Strong problem-solving and communication skills'
      ],
      benefits: [
        'Competitive salary and equity',
        'Health, dental, and vision insurance',
        'Unlimited PTO',
        'Remote work flexibility',
        '401(k) matching',
        'Professional development budget'
      ]
    })

    setLoading(false)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'applied':
        return 'bg-blue-100 text-blue-700'
      case 'reviewing':
        return 'bg-yellow-100 text-yellow-700'
      case 'interview-scheduled':
      case 'interview-completed':
        return 'bg-purple-100 text-purple-700'
      case 'offer':
        return 'bg-green-100 text-green-700'
      case 'rejected':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'applied':
        return <FileText className="w-5 h-5" />
      case 'reviewing':
        return <Clock className="w-5 h-5" />
      case 'interview-scheduled':
      case 'interview-completed':
        return <Video className="w-5 h-5" />
      case 'offer':
        return <CheckCircle className="w-5 h-5" />
      case 'rejected':
        return <XCircle className="w-5 h-5" />
      default:
        return <AlertCircle className="w-5 h-5" />
    }
  }

  const getInterviewIcon = (type: string) => {
    switch (type) {
      case 'phone':
        return <Phone className="w-5 h-5" />
      case 'video':
        return <Video className="w-5 h-5" />
      case 'onsite':
        return <Building2 className="w-5 h-5" />
      default:
        return <Calendar className="w-5 h-5" />
    }
  }

  const buildGoogleCalendarUrl = (interview: Interview) => {
    const start = new Date(interview.scheduledDate)
    const end = new Date(start.getTime() + interview.duration * 60_000)
    const format = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `${application?.jobTitle || 'Interview'} - ${application?.company || 'Company'}`,
      dates: `${format(start)}/${format(end)}`,
      details: `Interviewer: ${interview.interviewer}${interview.meetingLink ? `\nMeeting: ${interview.meetingLink}` : ''}`,
      location: interview.meetingLink || application?.location || '',
    })

    return `https://calendar.google.com/calendar/render?${params.toString()}`
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
            </div>
          ) : !application ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Application not found
              </h3>
              <button
                onClick={() => router.push('/jobs/applications')}
                className="mt-4 px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition"
              >
                View All Applications
              </button>
            </div>
          ) : (
            <>
          {/* Back Button */}
          <button
            onClick={() => router.push('/jobs/applications')}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Applications
          </button>

          {/* Header */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex items-start gap-6">
              <img
                src={application.companyLogo}
                alt={application.company}
                className="w-16 h-16 rounded-lg border border-gray-200"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${application.company}&background=0D8ABC&color=fff&size=64`
                }}
              />
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  {application.jobTitle}
                </h1>
                <p className="text-lg text-gray-700 mb-3">{application.company}</p>
                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {application.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-4 h-4" />
                    {application.employmentType}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-4 h-4" />
                    {application.salary}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Applied {new Date(application.appliedDate).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </div>
              <div className={`px-4 py-2 rounded-full font-semibold flex items-center gap-2 ${getStatusColor(application.currentStatus)}`}>
                {getStatusIcon(application.currentStatus)} {application.currentStatus.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-lg border border-gray-200 mb-6">
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`px-6 py-4 font-semibold border-b-2 transition ${
                    activeTab === 'overview'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab('interviews')}
                  className={`px-6 py-4 font-semibold border-b-2 transition ${
                    activeTab === 'interviews'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Interviews ({application.interviews.length})
                </button>
                <button
                  onClick={() => setActiveTab('documents')}
                  className={`px-6 py-4 font-semibold border-b-2 transition ${
                    activeTab === 'documents'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Documents
                </button>
              </div>
            </div>

            <div className="p-6">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Application Timeline */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Application Timeline</h3>
                    <div className="space-y-4">
                      {application.statusHistory.map((status, idx) => (
                        <div key={idx} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor(status.status)}`}>
                              {getStatusIcon(status.status)}
                            </div>,
                            {idx < application.statusHistory.length - 1 && (
                              <div className="w-0.5 h-12 bg-gray-200"></div>
                            )}
                          </div>
                          <div className="flex-1 pb-8">
                            <p className="font-semibold text-gray-900 mb-1">
                              {status.status.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                            </p>
                            <p className="text-sm text-gray-600 mb-2">
                              {new Date(status.timestamp).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit'
                              })}
                            </p>
                            {status.note && (
                              <p className="text-sm text-gray-700">{status.note}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recruiter Contact */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Recruiter Contact</h3>
                    <div className="space-y-3">
                      <p className="text-gray-900 font-semibold">{application.recruiterName}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="w-4 h-4" />
                        <a href={`mailto:${application.recruiterEmail}`} className="hover:text-blue-700 transition">
                          {application.recruiterEmail}
                        </a>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="w-4 h-4" />
                        <a href={`tel:${application.recruiterPhone}`} className="hover:text-blue-700 transition">
                          {application.recruiterPhone}
                        </a>
                      </div>
                      <a href={`mailto:${application.recruiterEmail}`} className="mt-3 w-full px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Send Message
                      </a>
                    </div>
                  </div>

                  {/* Job Description */}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-3">Job Description</h3>
                    <p className="text-gray-700 mb-4">{application.jobDescription}</p>
                    
                    <h4 className="font-bold text-gray-900 mb-2">Requirements</h4>
                    <ul className="list-disc list-inside space-y-1 mb-4">
                      {application.requirements.map((req, idx) => (
                        <li key={idx} className="text-gray-700">{req}</li>
                      ))}
                    </ul>

                    <h4 className="font-bold text-gray-900 mb-2">Benefits</h4>
                    <ul className="list-disc list-inside space-y-1">
                      {application.benefits.map((benefit, idx) => (
                        <li key={idx} className="text-gray-700">{benefit}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )} {activeTab === 'interviews' && (
                <div className="space-y-6">
                  {application.interviews.length > 0 ? (
                    application.interviews.map(interview => (
                      <div key={interview.id} className="bg-gray-50 rounded-lg p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-700">
                              {getInterviewIcon(interview.type)}
                            </div>
                            <div>
                              <h4 className="font-bold text-gray-900 mb-1">
                                {interview.type.charAt(0).toUpperCase() + interview.type.slice(1)} Interview
                              </h4>
                              <p className="text-sm text-gray-600">
                                {new Date(interview.scheduledDate).toLocaleDateString('en-US', {
                                  month: 'long',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: 'numeric',
                                  minute: '2-digit'
                                })} • {interview.duration} minutes
                              </p>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            interview.status === 'scheduled' 
                              ? 'bg-purple-100 text-purple-700'
                              : interview.status === 'completed'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {interview.status.charAt(0).toUpperCase() + interview.status.slice(1)}
                          </span>
                        </div>

                        <div className="mb-4">
                          <p className="text-sm text-gray-600 mb-1">Interviewer</p>
                          <p className="font-semibold text-gray-900">{interview.interviewer}</p>
                          <p className="text-sm text-gray-600">{interview.interviewerTitle}</p>
                        </div>

                        {interview.notes && (
                          <div className="mb-4 p-4 bg-white rounded-lg">
                            <p className="text-sm text-gray-700">{interview.notes}</p>
                          </div>
                        )} {interview.meetingLink && interview.status === 'scheduled' && (
                          <div className="flex gap-3">
                            <a
                              href={interview.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                            >
                              <ExternalLink className="w-4 h-4" />
                              Join Meeting
                            </a>
                            <a
                              href={buildGoogleCalendarUrl(interview)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center"
                            >
                              <Calendar className="w-4 h-4" />
                            </a>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        No interviews scheduled yet
                      </h3>
                      <p className="text-gray-600">
                        You'll be notified when an interview is scheduled'
                      </p>
                    </div>
                  )}
                </div>
              )} {activeTab === 'documents' && (
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-700">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">Resume</h4>
                        <p className="text-sm text-gray-600">Submitted with application</p>
                      </div>
                    </div>
                    <a
                      href={application.resumeUrl}
                      download
                      className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-green-700">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">Cover Letter</h4>
                        <p className="text-sm text-gray-600">Submitted with application</p>
                      </div>
                    </div>
                    <a
                      href={application.coverLetterUrl}
                      download
                      className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}