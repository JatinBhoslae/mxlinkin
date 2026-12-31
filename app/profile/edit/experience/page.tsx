'use client'

export const dynamic = 'force-dynamic'

// QA remediation: experience dates, suggestions and existing-record editing.
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { ProfileSuggestions } from '@/components/ProfileSuggestions'
import { Modal } from '@/components/ui/Modal'
import {
  Plus,
  Trash2,
  Edit2,
  Briefcase,
  ChevronDown,
  ChevronUp,
  X,
  Save
} from 'lucide-react'

interface Experience {
  id: string,
  title: string,
  company: string,
  location: string,
  startDate: string,
  endDate: string,
  isCurrentRole: boolean,
  description: string,
  skills: string[]
  logo?: string
}

// QA remediation (ExperienceEditPage): experience dates, suggestions and existing-record editing.
export default function ExperienceEditPage() {
  const router = useRouter()
  const [experiences, setExperiences] = useState<Experience[]>([])

  const [editingId, setEditingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [pendingDeleteExperienceId, setPendingDeleteExperienceId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Experience>({
    id: '',
    title: '',
    company: '',
    location: '',
    startDate: '',
    endDate: '',
    isCurrentRole: false,
    description: '',
    skills: []
  })

  const normalize = (row: any): Experience => ({ ...row, startDate: row.startDate?.slice(0, 7) || '', endDate: row.endDate?.slice(0, 7) || '', location: row.location || '', description: row.description || '', isCurrentRole: row.isCurrent, skills: [] })
  useEffect(() => {
    fetch('/api/profile/me').then(async res => { if (!res.ok) throw new Error('Could not load profile'); return res.json() }).then(data => setExperiences((data.experiences || []).map(normalize))).catch(e => alert(e.message))
  }, [])

  const handleAddNew = () => {
    setFormData({
      id: Date.now().toString(),
      title: '',
      company: '',
      location: '',
      startDate: '',
      endDate: '',
      isCurrentRole: false,
      description: '',
      skills: []
    })
    setShowForm(true)
    setEditingId(null)
  }

  const handleEdit = (exp: Experience) => {
    setFormData(exp)
    setEditingId(exp.id)
    setShowForm(true)
  }

  // QA remediation (handleSave): experience dates, suggestions and existing-record editing.
  const handleSave = async () => {
    if (!formData.title.trim() || !formData.company.trim() || !formData.startDate) { alert('Please fill in all required fields'); return }
    const payload = { ...formData, startDate: formData.startDate ? `${formData.startDate}-01` : null, endDate: !formData.isCurrentRole && formData.endDate ? `${formData.endDate}-01` : null, isCurrent: formData.isCurrentRole }
    try {
      const res = await fetch('/api/profile/experience' + (editingId ? `/${editingId}` : ''), { method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const row = await res.json(); if (!res.ok) throw new Error(row.error || 'Unable to save')
      setExperiences(prev => editingId ? prev.map(e => e.id === editingId ? normalize(row) : e) : [...prev, normalize(row)])
      setShowForm(false); setEditingId(null)
    } catch (e) { alert(e instanceof Error ? e.message : 'Unable to save') }
  }
  // QA remediation (handleDelete): experience dates, suggestions and existing-record editing.
  const handleDelete = async (id: string) => {
    try { const res = await fetch(`/api/profile/experience/${id}`, { method: 'DELETE' }); if (!res.ok) throw new Error('Unable to delete'); setExperiences(prev => prev.filter(e => e.id !== id)) } catch (e) { alert(e instanceof Error ? e.message : 'Unable to delete') }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      isCurrentRole: e.target.checked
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
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Experience</h1>
              <p className="text-sm text-gray-600 mt-1">Manage your work history</p>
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
                Add Position
              </button>
            )}

            {/* Add/Edit Form */}
            {showForm && (
              <div className="bg-gray-50 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {editingId ? 'Edit Position' : 'Add New Position'}
                </h3>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Job Title *
                      </label>
                      <input
                        type="text"
                        name="title" list="edit-title"
                        value={formData.title}
                        onChange={handleInputChange}
                        placeholder="e.g. Product Manager"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                      <ProfileSuggestions kind="title" id="edit-title" query={formData.title} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company *
                      </label>
                      <input
                        type="text"
                        name="company" list="edit-company"
                        value={formData.company}
                        onChange={handleInputChange}
                        placeholder="e.g. Tech Innovations"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                      <ProfileSuggestions kind="company" id="edit-company" query={formData.company} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      name="location" list="edit-location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder="City, Country"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
                    />
                      <ProfileSuggestions kind="location" id="edit-location" query={formData.location} />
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
                        disabled={formData.isCurrentRole}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={formData.isCurrentRole}
                          onChange={handleCheckboxChange}
                          className="w-4 h-4 rounded border-gray-300 text-blue-600"
                        />
                        <span className="text-sm font-medium text-gray-700">Current</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Describe your responsibilities and achievements..."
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
                      Save Position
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

            {/* Experience List */}
            <div className="space-y-3">
              {experiences.map(exp => (
                <div
                  key={exp.id}
                  className="border border-gray-200 rounded-lg overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedId(expandedId === exp.id ? null : exp.id)}
                    className="w-full px-6 py-4 bg-white hover:bg-gray-50 transition flex items-center justify-between"
                  >
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0" />
                      <div className="text-left flex-1">
                        <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                        <p className="text-sm text-gray-600">{exp.company}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(exp.startDate)} - {exp.isCurrentRole ? 'Present' : formatDate(exp.endDate)}
                        </p>
                      </div>
                      {exp.isCurrentRole && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    {expandedId === exp.id ? (
                      <ChevronUp size={20} className="text-gray-400" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-400" />
                    )}
                  </button>

                  {expandedId === exp.id && (
                    <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 space-y-4">
                      <div>
                        <p className="text-sm text-gray-600">{exp.description}</p>
                      </div>

                      {exp.skills.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Skills</p>
                          <div className="flex flex-wrap gap-2">
                            {exp.skills.map(skill => (
                              <span
                                key={skill}
                                className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-3 pt-4 border-t border-gray-200">
                        <button
                          onClick={() => handleEdit(exp)}
                          className="flex-1 px-3 py-2 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition flex items-center justify-center gap-2"
                        >
                          <Edit2 size={16} />
                          Edit
                        </button>
                        <button
                          onClick={() => setPendingDeleteExperienceId(exp.id)}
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

            {experiences.length === 0 && !showForm && (
              <div className="text-center py-12">
                <Briefcase size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600">No experience added yet</p>
              </div>
            )}
          </div>
      </main>

      <Modal
        isOpen={!!pendingDeleteExperienceId}
        onClose={() => setPendingDeleteExperienceId(null)}
        title="Delete experience?"
      >
        <p className="text-sm text-gray-600 mb-6">This experience entry will be removed.</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteExperienceId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!pendingDeleteExperienceId) return
              const experienceId = pendingDeleteExperienceId
              setPendingDeleteExperienceId(null)
              handleDelete(experienceId)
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
