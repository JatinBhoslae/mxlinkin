'use client'

export const dynamic = 'force-dynamic'

// QA remediation: education dates and existing-record editing.
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Modal } from '@/components/ui/Modal'
import {
  Plus,
  Trash2,
  Edit2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  X,
  Save
} from 'lucide-react'

interface Education {
  id: string,
  school: string,
  degree: string,
  fieldOfStudy: string,
  startDate: string,
  endDate: string,
  grade: string,
  description: string,
  activities: string[]
  logo?: string
}

// QA remediation (EducationEditPage): education dates and existing-record editing.
export default function EducationEditPage() {
  const router = useRouter()
  const [educations, setEducations] = useState<Education[]>([])

  const [editingId, setEditingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [pendingDeleteEducationId, setPendingDeleteEducationId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Education>({
    id: '',
    school: '',
    degree: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: '',
    grade: '',
    description: '',
    activities: []
  })

  const normalize = (row: any): Education => ({ ...row, startDate: row.startDate?.slice(0, 7) || '', endDate: row.endDate?.slice(0, 7) || '', degree: row.degree || '', fieldOfStudy: row.fieldOfStudy || '', grade: row.grade || '', description: row.activities || '', activities: [] })
  useEffect(() => {
    fetch('/api/profile/me').then(async res => { if (!res.ok) throw new Error('Could not load profile'); return res.json() }).then(data => setEducations((data.educations || []).map(normalize))).catch(e => alert(e.message))
  }, [])

  const handleAddNew = () => {
    setFormData({
      id: Date.now().toString(),
      school: '',
      degree: '',
      fieldOfStudy: '',
      startDate: '',
      endDate: '',
      grade: '',
      description: '',
      activities: []
    })
    setShowForm(true)
    setEditingId(null)
  }

  const handleEdit = (edu: Education) => {
    setFormData(edu)
    setEditingId(edu.id)
    setShowForm(true)
  }

  // QA remediation (handleSave): education dates and existing-record editing.
  const handleSave = async () => {
    if (!formData.school.trim() || !formData.degree.trim()) { alert('Please fill in all required fields'); return }
    const payload = { ...formData, startDate: formData.startDate ? `${formData.startDate}-01` : null, endDate: formData.endDate ? `${formData.endDate}-01` : null, activities: formData.description }
    try {
      const res = await fetch('/api/profile/education' + (editingId ? `/${editingId}` : ''), { method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const row = await res.json(); if (!res.ok) throw new Error(row.error || 'Unable to save')
      setEducations(prev => editingId ? prev.map(e => e.id === editingId ? normalize(row) : e) : [...prev, normalize(row)])
      setShowForm(false); setEditingId(null)
    } catch (e) { alert(e instanceof Error ? e.message : 'Unable to save') }
  }
  // QA remediation (handleDelete): education dates and existing-record editing.
  const handleDelete = async (id: string) => {
    try { const res = await fetch(`/api/profile/education/${id}`, { method: 'DELETE' }); if (!res.ok) throw new Error('Unable to delete'); setEducations(prev => prev.filter(e => e.id !== id)) } catch (e) { alert(e instanceof Error ? e.message : 'Unable to delete') }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    const [year, month] = dateStr.split('-')
    const date = new Date(parseInt(year), parseInt(month) - 1)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <main className="flex-1 w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Education</h1>
              <p className="text-sm text-gray-600 mt-1">Manage your educational background</p>
            </div>
            <button
              onClick={() => router.back()}
              className="p-2 text-gray-500 hover:bg-gray-200/60 rounded-full transition-colors cursor-pointer"
            >
              <X size={24} />
            </button>
          </div>

            {/* Add New Button */}
            {!showForm && (
              <button
                onClick={handleAddNew}
                className="mb-6 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-blue-600 hover:bg-blue-50 transition flex items-center justify-center gap-2"
              >
                <Plus size={20} />
                Add Education
              </button>
            )}

            {/* Add/Edit Form */}
            {showForm && (
              <div className="bg-gray-50 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {editingId ? 'Edit Education' : 'Add Education'}
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      School/University *
                    </label>
                    <input
                      type="text"
                      name="school"
                      value={formData.school}
                      onChange={handleInputChange}
                      placeholder="e.g. Stanford University"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Degree *
                      </label>
                      <input
                        type="text"
                        name="degree"
                        value={formData.degree}
                        onChange={handleInputChange}
                        placeholder="e.g. Bachelor of Science"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Field of Study
                      </label>
                      <input
                        type="text"
                        name="fieldOfStudy"
                        value={formData.fieldOfStudy}
                        onChange={handleInputChange}
                        placeholder="e.g. Computer Science"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start Date
                      </label>
                      <input
                        type="month"
                        name="startDate"
                        value={formData.startDate}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        End Date
                      </label>
                      <input
                        type="month"
                        name="endDate"
                        value={formData.endDate}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Grade
                      </label>
                      <input
                        type="text"
                        name="grade"
                        value={formData.grade}
                        onChange={handleInputChange}
                        placeholder="e.g. 3.8"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description / Activities
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Describe your studies, thesis, clubs, and activities..."
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleSave}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2"
                    >
                      <Save size={18} />
                      Save Education
                    </button>
                    <button
                      onClick={() => {
                        setShowForm(false)
                        setEditingId(null)
                      }}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Education List */}
            <div className="space-y-3">
              {educations.map(edu => (
                <div
                  key={edu.id}
                  className="border border-gray-200 rounded-lg overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedId(expandedId === edu.id ? null : edu.id)}
                    className="w-full px-6 py-4 bg-white hover:bg-gray-50 transition flex items-center justify-between"
                  >
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0" />
                      <div className="text-left flex-1">
                        <h3 className="font-semibold text-gray-900">{edu.school}</h3>
                        <p className="text-sm text-gray-600">{edu.degree}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(edu.startDate)} - {formatDate(edu.endDate)}
                        </p>
                      </div>
                    </div>
                    {expandedId === edu.id ? (
                      <ChevronUp size={20} className="text-gray-400" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-400" />
                    )}
                  </button>

                  {expandedId === edu.id && (
                    <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Field of Study</p>
                          <p className="font-medium text-gray-900">{edu.fieldOfStudy}</p>
                        </div>
                        {edu.grade && (
                          <div>
                            <p className="text-gray-600">Grade</p>
                            <p className="font-medium text-gray-900">{edu.grade}</p>
                          </div>
                        )}
                      </div>

                      {edu.description && (
                        <div>
                          <p className="text-sm text-gray-600">{edu.description}</p>
                        </div>
                      )}

                      <div className="flex gap-3 pt-4 border-t border-gray-200">
                        <button
                          onClick={() => handleEdit(edu)}
                          className="flex-1 px-3 py-2 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition flex items-center justify-center gap-2"
                        >
                          <Edit2 size={16} />
                          Edit
                        </button>
                        <button
                          onClick={() => setPendingDeleteEducationId(edu.id)}
                          className="flex-1 px-3 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition flex items-center justify-center gap-2"
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {educations.length === 0 && !showForm && (
              <div className="text-center py-12">
                <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600">No education added yet</p>
              </div>
            )}
          </div>
      </main>

      <Modal
        isOpen={!!pendingDeleteEducationId}
        onClose={() => setPendingDeleteEducationId(null)}
        title="Delete education?"
      >
        <p className="text-sm text-gray-600 mb-6">This education entry will be removed.</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteEducationId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!pendingDeleteEducationId) return
              const educationId = pendingDeleteEducationId
              setPendingDeleteEducationId(null)
              handleDelete(educationId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
