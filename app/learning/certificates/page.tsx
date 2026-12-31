'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Award, Download, Share2, Eye, Calendar, BookOpen, Star, CheckCircle, ExternalLink } from 'lucide-react'

interface Certificate {
  id: string,
  courseTitle: string,
  instructor: string,
  completionDate: string,
  certificateUrl: string,
  skills: string[],
  duration: string,
  grade: number,
  credentialId: string,
  issuer: string,
  thumbnailUrl: string
}

export default function CertificatesPage() {
  const router = useRouter()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null)

  async function fetchCertificates() {
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setCertificates([
      {
        id: '1',
        courseTitle: 'Advanced React Patterns & Best Practices',
        instructor: 'Sarah Johnson',
        completionDate: '2026-01-15',
        certificateUrl: '#',
        skills: ['React', 'Hooks', 'Context API', 'Performance Optimization', 'Testing'],
        duration: '12 hours',
        grade: 95,
        credentialId: 'CERT-2026-001234',
        issuer: 'MXLinkin Learning',
        thumbnailUrl: 'https://via.placeholder.com/400x300/3b82f6/ffffff?text=React+Certificate'
      },
      {
        id: '2',
        courseTitle: 'Full Stack Development with Node.js & Express',
        instructor: 'Michael Chen',
        completionDate: '2026-01-10',
        certificateUrl: '#',
        skills: ['Node.js', 'Express', 'MongoDB', 'REST APIs', 'Authentication'],
        duration: '16 hours',
        grade: 92,
        credentialId: 'CERT-2026-001189',
        issuer: 'MXLinkin Learning',
        thumbnailUrl: 'https://via.placeholder.com/400x300/10b981/ffffff?text=Node.js+Certificate'
      },
      {
        id: '3',
        courseTitle: 'Machine Learning Fundamentals',
        instructor: 'Dr. Emily Rodriguez',
        completionDate: '2025-12-20',
        certificateUrl: '#',
        skills: ['Python', 'TensorFlow', 'Data Analysis', 'Neural Networks', 'Model Training'],
        duration: '20 hours',
        grade: 88,
        credentialId: 'CERT-2025-009876',
        issuer: 'MXLinkin Learning',
        thumbnailUrl: 'https://via.placeholder.com/400x300/8b5cf6/ffffff?text=ML+Certificate'
      },
      {
        id: '4',
        courseTitle: 'Cloud Architecture with AWS',
        instructor: 'David Kim',
        completionDate: '2025-12-05',
        certificateUrl: '#',
        skills: ['AWS', 'EC2', 'S3', 'Lambda', 'CloudFormation', 'Security'],
        duration: '18 hours',
        grade: 97,
        credentialId: 'CERT-2025-009654',
        issuer: 'MXLinkin Learning',
        thumbnailUrl: 'https://via.placeholder.com/400x300/f59e0b/ffffff?text=AWS+Certificate'
      },
      {
        id: '5',
        courseTitle: 'UX Design Principles & User Research',
        instructor: 'Jessica Park',
        completionDate: '2025-11-28',
        certificateUrl: '#',
        skills: ['UX Design', 'Figma', 'User Research', 'Prototyping', 'Usability Testing'],
        duration: '14 hours',
        grade: 90,
        credentialId: 'CERT-2025-009432',
        issuer: 'MXLinkin Learning',
        thumbnailUrl: 'https://via.placeholder.com/400x300/ec4899/ffffff?text=UX+Certificate'
      },
      {
        id: '6',
        courseTitle: 'DevOps & CI/CD Pipeline Mastery',
        instructor: 'Alex Thompson',
        completionDate: '2025-11-15',
        certificateUrl: '#',
        skills: ['Docker', 'Kubernetes', 'Jenkins', 'GitLab CI', 'Monitoring'],
        duration: '22 hours',
        grade: 94,
        credentialId: 'CERT-2025-009210',
        issuer: 'MXLinkin Learning',
        thumbnailUrl: 'https://via.placeholder.com/400x300/06b6d4/ffffff?text=DevOps+Certificate'
      }
    ])

    setLoading(false)
  }

  useEffect(() => {
    fetchCertificates()
  }, [])

  const handleShare = (certificate: Certificate) => {
    const shareText = `I've completed "${certificate.courseTitle}" with a ${certificate.grade}% grade! 🎓`
    const shareUrl = `https://mxlinkin.com/certificates/${certificate.credentialId}`
    
    if (navigator.share) {
      navigator.share({
        title: certificate.courseTitle,
        text: shareText,
        url: shareUrl
      })
    } else {
      navigator.clipboard.writeText(`${shareText}\n${shareUrl}`)
      alert('Link copied to clipboard!')
    }
  }

  const getGradeColor = (grade: number) => {
    if (grade >= 90) return 'text-green-600 bg-green-100'
    if (grade >= 80) return 'text-blue-600 bg-blue-100'
    if (grade >= 70) return 'text-yellow-600 bg-yellow-100'
    return 'text-gray-600 bg-gray-100'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="h-64 bg-gray-300 rounded"></div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <Award className="w-8 h-8 text-blue-700" />
              My Certificates
            </h1>
            <p className="text-gray-600">
              Showcase your learning achievements and professional development
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Total Certificates</p>
                  <p className="text-3xl font-bold text-gray-900">{certificates.length}</p>
                </div>
                <Award className="w-12 h-12 text-blue-100 bg-blue-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Avg. Grade</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {Math.round(certificates.reduce((sum, cert) => sum + cert.grade, 0) / certificates.length)}%
                  </p>
                </div>
                <Star className="w-12 h-12 text-yellow-100 bg-yellow-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Learning Hours</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {certificates.reduce((sum, cert) => sum + parseInt(cert.duration), 0)}
                  </p>
                </div>
                <BookOpen className="w-12 h-12 text-green-100 bg-green-50 p-2 rounded-lg" />
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">Skills Acquired</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {new Set(certificates.flatMap(c => c.skills)).size}
                  </p>
                </div>
                <CheckCircle className="w-12 h-12 text-purple-100 bg-purple-50 p-2 rounded-lg" />
              </div>
            </div>
          </div>

          {/* Certificates Grid */}
          {certificates.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {certificates.map(certificate => (
                <div
                  key={certificate.id}
                  className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:border-gray-300 transition group"
                >
                  {/* Certificate Thumbnail */}
                  <div className="relative h-48 bg-gradient-to-br from-blue-600 to-blue-800 overflow-hidden">
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <Award className="w-16 h-16 text-white mb-4" />
                      <h3 className="text-white font-bold text-lg line-clamp-2">
                        {certificate.courseTitle}
                      </h3>
                      <p className="text-blue-100 text-sm mt-2">
                        {certificate.issuer}
                      </p>
                    </div>
                  </div>

                  {/* Certificate Info */}
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`px-3 py-1 rounded-full text-sm font-bold ${getGradeColor(certificate.grade)}`}>
                        {certificate.grade}% Grade
                      </div>
                      <span className="text-sm text-gray-600 flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(certificate.completionDate).toLocaleDateString('en-US', { 
                          month: 'short',
                          year: 'numeric' 
                        })}
                      </span>
                    </div>

                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">
                        Instructor: <span className="font-semibold text-gray-900">{certificate.instructor}</span>
                      </p>
                      <p className="text-sm text-gray-600">
                        Duration: <span className="font-semibold text-gray-900">{certificate.duration}</span>
                      </p>
                    </div>

                    {/* Skills */}
                    <div className="mb-4">
                      <p className="text-sm font-semibold text-gray-900 mb-2">Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {certificate.skills.slice(0, 3).map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                        {certificate.skills.length > 3 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                            +{certificate.skills.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Credential ID */}
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Credential ID</p>
                      <p className="text-sm font-mono text-gray-900">{certificate.credentialId}</p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedCertificate(certificate)}
                        className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                      <button
                        onClick={() => handleShare(certificate)}
                        className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <a
                        href={certificate.certificateUrl}
                        download
                        className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                No certificates yet
              </h3>
              <p className="text-gray-600 mb-6">
                Start learning to earn certificates and showcase your skills
              </p>
              <button
                onClick={() => router.push('/learning')}
                className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition inline-flex items-center gap-2"
              >
                <BookOpen className="w-5 h-5" />
                Explore Courses
              </button>
            </div>
          )}
          {/* Certificate Detail Modal */}
          {selectedCertificate && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900">Certificate Details</h2>
                  <button
                    onClick={() => setSelectedCertificate(null)}
                    className="text-gray-600 hover:text-gray-900 text-2xl"
                  >
                    ×
                  </button>
                </div>
                <div className="p-6">
                  {/* Certificate Preview */}
                  <div className="mb-6 p-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg text-white text-center">
                    <Award className="w-24 h-24 mx-auto mb-4" />
                    <h3 className="text-3xl font-bold mb-2">{selectedCertificate.courseTitle}</h3>
                    <p className="text-blue-100 mb-4">{selectedCertificate.issuer}</p>
                    <p className="text-blue-100 text-lg mb-2">Awarded to</p>
                    <p className="text-2xl font-bold mb-4">Your Name</p>
                    <div className="flex items-center justify-center gap-8 text-blue-100">
                      <div>
                        <p className="text-sm">Completion Date</p>
                        <p className="font-bold">{new Date(selectedCertificate.completionDate).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric' 
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm">Grade</p>
                        <p className="font-bold">{selectedCertificate.grade}%</p>
                      </div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="grid md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <h4 className="font-bold text-gray-900 mb-3">Course Information</h4>
                      <div className="space-y-2 text-sm">
                        <p className="text-gray-600">
                          Instructor: <span className="font-semibold text-gray-900">{selectedCertificate.instructor}</span>
                        </p>
                        <p className="text-gray-600">
                          Duration: <span className="font-semibold text-gray-900">{selectedCertificate.duration}</span>
                        </p>
                        <p className="text-gray-600">
                          Credential ID: <span className="font-mono font-semibold text-gray-900">{selectedCertificate.credentialId}</span>
                        </p>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 mb-3">Skills Mastered</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedCertificate.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <a
                      href={selectedCertificate.certificateUrl}
                      download
                      className="flex-1 px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition text-center flex items-center justify-center gap-2"
                    >
                      <Download className="w-5 h-5" />
                      Download PDF
                    </a>
                    <button
                      onClick={() => handleShare(selectedCertificate)}
                      className="flex-1 px-6 py-3 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-5 h-5" />
                      Share
                    </button>
                    <button
                      onClick={() => window.open(`https://mxlinkin.com/certificates/${selectedCertificate.credentialId}`, '_blank')}
                      className="flex-1 px-6 py-3 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-5 h-5" />
                      Verify
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}