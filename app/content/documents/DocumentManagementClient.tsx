'use client'

import { useState, useEffect } from 'react'
import { FileText, Upload, Download, Trash2, Eye, Share2, Search, Plus } from 'lucide-react'
import Link from 'next/link'

interface Document {
  id: string
  title: string
  description: string
  fileType: 'pdf' | 'docx' | 'pptx' | 'xlsx' | 'txt'
  fileSize: string
  uploadedAt: string
  views: number
  downloads: number
  shared: boolean
  url: string
}

export function DocumentManagementClient() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pdf' | 'docx' | 'pptx' | 'xlsx'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchDocuments()
  }, [])

  const fetchDocuments = async () => {
    try {
      setLoading(true)
      await new Promise((resolve) => setTimeout(resolve, 900))

      const mockDocuments: Document[] = [
        {
          id: '1',
          title: 'Resume - John Doe 2024',
          description: 'Updated professional resume with latest experience and skills',
          fileType: 'pdf',
          fileSize: '245 KB',
          uploadedAt: '2024-01-28T10:00:00',
          views: 342,
          downloads: 89,
          shared: true,
          url: '/documents/resume.pdf',
        },
        {
          id: '2',
          title: 'Project Proposal - Q1 2024',
          description: 'Detailed proposal for the new product launch initiative',
          fileType: 'pptx',
          fileSize: '1.2 MB',
          uploadedAt: '2024-01-25T14:30:00',
          views: 156,
          downloads: 34,
          shared: true,
          url: '/documents/proposal.pptx',
        },
        {
          id: '3',
          title: 'Sales Report - January',
          description: 'Monthly sales analysis and performance metrics',
          fileType: 'xlsx',
          fileSize: '487 KB',
          uploadedAt: '2024-01-20T09:15:00',
          views: 98,
          downloads: 23,
          shared: false,
          url: '/documents/sales-report.xlsx',
        },
        {
          id: '4',
          title: 'Meeting Notes - Strategy Session',
          description: 'Key takeaways and action items from leadership meeting',
          fileType: 'docx',
          fileSize: '156 KB',
          uploadedAt: '2024-01-18T16:45:00',
          views: 67,
          downloads: 12,
          shared: false,
          url: '/documents/meeting-notes.docx',
        },
        {
          id: '5',
          title: 'Technical Architecture Document',
          description: 'System design and architecture overview for new platform',
          fileType: 'pdf',
          fileSize: '892 KB',
          uploadedAt: '2024-01-15T11:20:00',
          views: 234,
          downloads: 56,
          shared: true,
          url: '/documents/tech-arch.pdf',
        },
        {
          id: '6',
          title: 'Brand Guidelines 2024',
          description: 'Complete brand identity and usage guidelines',
          fileType: 'pdf',
          fileSize: '3.4 MB',
          uploadedAt: '2024-01-10T13:30:00',
          views: 178,
          downloads: 45,
          shared: true,
          url: '/documents/brand-guidelines.pdf',
        },
      ]

      setDocuments(mockDocuments)
    } catch (error) {
      console.error('Failed to fetch documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async () => {
    setUploading(true)
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setUploading(false)
  }

  const handleDelete = (id: string) => {
    setDocuments(documents.filter((d) => d.id !== id))
  }

  const filteredDocuments = documents.filter((doc) => {
    const matchesFilter = filter === 'all' || doc.fileType === filter
    const matchesSearch =
      searchQuery === '' ||
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.description.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const getFileTypeColor = (type: string) => {
    switch (type) {
      case 'pdf':
        return 'bg-red-100 text-red-700'
      case 'docx':
        return 'bg-blue-100 text-blue-700'
      case 'pptx':
        return 'bg-orange-100 text-orange-700'
      case 'xlsx':
        return 'bg-green-100 text-green-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const stats = {
    total: documents.length,
    totalViews: documents.reduce((sum, d) => sum + d.views, 0),
    totalDownloads: documents.reduce((sum, d) => sum + d.downloads, 0),
    shared: documents.filter((d) => d.shared).length,
  }

  const getTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    return `${diffDays}d ago`
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
        <div className="space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-2/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-full"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-700" />
            Documents
          </h1>
          <p className="text-gray-600">Upload and manage your professional documents</p>
        </div>
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="px-6 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg font-semibold transition flex items-center gap-2"
        >
          {uploading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              Upload Document
            </>
          )}
        </button>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Total Documents</p>
            <FileText className="w-5 h-5 text-blue-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Total Views</p>
            <Eye className="w-5 h-5 text-purple-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{stats.totalViews}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Downloads</p>
            <Download className="w-5 h-5 text-green-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{stats.totalDownloads}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Shared</p>
            <Share2 className="w-5 h-5 text-orange-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{stats.shared}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex gap-3 mb-4">
          {(['all', 'pdf', 'docx', 'pptx', 'xlsx'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full font-semibold transition ${
                filter === f
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
              }`}
            >
              {f === 'all' ? 'All' : f.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Documents List */}
      {filteredDocuments.length > 0 ? (
        <div className="space-y-4">
          {filteredDocuments.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText className="w-6 h-6 text-gray-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${getFileTypeColor(
                            doc.fileType
                          )}`}
                        >
                          {doc.fileType.toUpperCase()}
                        </span>
                        <span className="text-sm text-gray-600">{doc.fileSize}</span>
                        {doc.shared && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold flex items-center gap-1">
                            <Share2 className="w-3 h-3" />
                            Shared
                          </span>
                        )}
                        <span className="text-sm text-gray-600">• {getTimeAgo(doc.uploadedAt)}</span>
                      </div>
                      <Link href={doc.url}>
                        <h3 className="text-xl font-bold text-gray-900 hover:text-blue-700 mb-2 transition">
                          {doc.title}
                        </h3>
                      </Link>
                      <p className="text-gray-700 mb-3">{doc.description}</p>
                      <div className="flex items-center gap-6 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          {doc.views} views
                        </span>
                        <span className="flex items-center gap-1">
                          <Download className="w-4 h-4" />
                          {doc.downloads} downloads
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={doc.url}
                        download
                        className="p-2 hover:bg-blue-50 text-blue-700 rounded-lg transition"
                        title="Download"
                      >
                        <Download className="w-5 h-5" />
                      </a>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 font-medium mb-2">No documents found</p>
          <p className="text-sm text-gray-500 mb-6">Upload your first document to get started</p>
          <button
            onClick={handleUpload}
            className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition"
          >
            Upload Document
          </button>
        </div>
      )}
    </main>
  )
}
