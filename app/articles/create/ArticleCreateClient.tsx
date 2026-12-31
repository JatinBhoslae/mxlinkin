'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Eye } from 'lucide-react'
import Link from 'next/link'

type WorkflowState = 'DRAFT' | 'UNDER_REVIEW' | 'READY_TO_PUBLISH' | 'PUBLISHED'

export default function ArticleCreateClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [currentTag, setCurrentTag] = useState('')
  const [saving, setSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [collaboratorEmails, setCollaboratorEmails] = useState<string[]>([])
  const [currentCollaboratorEmail, setCurrentCollaboratorEmail] = useState('')

  const handleAddTag = () => {
    if (currentTag.trim() && !tags.includes(currentTag.trim())) {
      setTags([...tags, currentTag.trim()])
      setCurrentTag('')
    }
  }

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag))
  }

  const handleAddCollaboratorEmail = () => {
    const normalized = currentCollaboratorEmail.trim().toLowerCase()
    if (!normalized || collaboratorEmails.includes(normalized) || normalized === session?.user?.email?.toLowerCase()) {
      return
    }

    setCollaboratorEmails([...collaboratorEmails, normalized])
    setCurrentCollaboratorEmail('')
  }

  const handleRemoveCollaboratorEmail = (email: string) => {
    setCollaboratorEmails(collaboratorEmails.filter((item) => item !== email))
  }

  const handleSave = async (workflowState: WorkflowState, publishNow = false) => {
    if (!title.trim() || !content.trim()) {
      alert('Please fill in all fields before saving')
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          tags,
          collaboratorEmails,
          workflowState,
          isDraft: !publishNow
        })
      })

      if (response.ok) {
        const article = await response.json()
        alert(publishNow ? 'Article published successfully!' : 'Article saved successfully!')
        router.push(`/articles/${article.id}`)
      } else {
        const result = await response.json().catch(() => null)
        alert(response.status === 401 ? 'Please sign in again before saving.' : result?.error || 'Failed to save article')
      }
    } catch (error) {
      console.error(error)
      alert('An error occurred while publishing')
    } finally {
      setSaving(false)
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] py-6">
        <div className="max-w-[1128px] mx-auto px-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
            <p className="text-blue-900 mb-4">Please sign in to create an article.</p>
            <Link href="/auth/signin">
              <button className="px-6 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800">
                Sign In
              </button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[900px] mx-auto px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link href="/articles" className="flex items-center gap-2 text-blue-700 hover:text-blue-800">
            <ArrowLeft size={20} />
            <span className="font-semibold">Back to Articles</span>
          </Link>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 rounded-full border border-gray-200 hover:bg-gray-50"
          >
            <Eye size={18} />
            <span>{showPreview ? 'Edit' : 'Preview'}</span>
          </button>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-lg border border-gray-200 p-8">
          {!showPreview ? (
            <>
              {/* Title Input */}
              <input
                type="text"
                placeholder="Article Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                className="w-full mb-6 text-4xl font-bold outline-none placeholder-gray-300"
              />

              {/* Subtitle/Summary */}
              <textarea
                placeholder="Write a brief summary of your article..."
                className="w-full mb-6 p-4 border border-gray-200 rounded-lg outline-none focus:border-blue-500 resize-none"
                rows={3}
              />

              {/* Content Editor */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Article Content</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Share your insights and expertise here..."
                  className="w-full p-4 border border-gray-200 rounded-lg outline-none focus:border-blue-500 resize-none font-mono"
                  rows={15}
                />
              </div>

              {/* Tags */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tags</label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={currentTag}
                    onChange={(e) => setCurrentTag(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                    placeholder="Add a tag and press Enter"
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={handleAddTag}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    Add
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        {tag}
                        <button
                          onClick={() => handleRemoveTag(tag)}
                          className="text-blue-600 hover:text-blue-900 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Collaborators */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Collaborator Emails</label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="email"
                    value={currentCollaboratorEmail}
                    onChange={(e) => setCurrentCollaboratorEmail(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCollaboratorEmail())}
                    placeholder="Add collaborator email and press Enter"
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddCollaboratorEmail}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    Add
                  </button>
                </div>
                {collaboratorEmails.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {collaboratorEmails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm"
                      >
                        {email}
                        <button
                          type="button"
                          onClick={() => handleRemoveCollaboratorEmail(email)}
                          className="text-purple-600 hover:text-purple-900 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => handleSave('DRAFT', false)}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 disabled:opacity-50"
                >
                  <Save size={18} />
                  <span>{saving ? 'Saving...' : 'Save Draft'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('UNDER_REVIEW', false)}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 disabled:opacity-50"
                >
                  <span>{saving ? 'Submitting...' : 'Submit for Review'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('PUBLISHED', true)}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2 bg-green-700 text-white rounded-full hover:bg-green-800 disabled:opacity-50"
                >
                  <span>{saving ? 'Publishing...' : 'Publish Now'}</span>
                </button>
                <Link href="/articles">
                  <button className="px-6 py-2 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200">
                    Cancel
                  </button>
                </Link>
              </div>
            </>
          ) : (
            <div className="prose prose-lg max-w-none">
              <h1 className="text-4xl font-bold mb-4">{title || 'Article Title'}</h1>
              <div className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {content || 'Your article content will appear here...'}
              </div>
              {tags.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
