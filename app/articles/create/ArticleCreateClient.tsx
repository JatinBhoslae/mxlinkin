'use client'

// QA remediation: article submission validation, workflows and suggestions.
import { useState, useEffect } from 'react'
import { TOPICS, SKILLS } from '@/lib/profile-catalog'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Eye } from 'lucide-react'
import Link from 'next/link'

type WorkflowState = 'DRAFT' | 'UNDER_REVIEW' | 'READY_TO_PUBLISH' | 'PUBLISHED'

// QA remediation (ArticleCreateClient): article submission validation, workflows and suggestions.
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
  const [error, setError] = useState('')
  const [emailOptions, setEmailOptions] = useState<string[]>([])
  const [tagOptions, setTagOptions] = useState<string[]>([])
  // QA: only suggest contact emails explicitly visible to connected users.
  useEffect(() => {
    setEmailOptions([])
    if (currentCollaboratorEmail.trim().length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => { fetch(`/api/articles/collaborator-suggestions?q=${encodeURIComponent(currentCollaboratorEmail)}`, {signal: controller.signal}).then(r => r.ok ? r.json() : {emails: []}).then(d => {if (!controller.signal.aborted) setEmailOptions(d.emails || [])}).catch(() => {}) }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [currentCollaboratorEmail])
  useEffect(() => {
    const q = currentTag.trim().replace(/^#/, '')
    setTagOptions(q ? [...new Set([...TOPICS, ...SKILLS])].filter(t => t.toLowerCase().includes(q.toLowerCase())).slice(0, 15) : [])
  }, [currentTag])

  const handleAddTag = () => {
    if (currentTag.trim() && !tags.includes(currentTag.trim())) {
      setTags([...tags, currentTag.trim()])
      setCurrentTag('')
    }
  }

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag))
  }

  // QA remediation (handleAddCollaboratorEmail): article submission validation, workflows and suggestions.
  const handleAddCollaboratorEmail = () => {
    const normalized = currentCollaboratorEmail.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) { setError('Enter a valid collaborator email address.'); return }
    setError('')
    if (!normalized || collaboratorEmails.includes(normalized) || normalized === session?.user?.email?.toLowerCase()) {
      return
    }

    setCollaboratorEmails([...collaboratorEmails, normalized])
    setCurrentCollaboratorEmail('')
  }

  const handleRemoveCollaboratorEmail = (email: string) => {
    setCollaboratorEmails(collaboratorEmails.filter((item) => item !== email))
  }

  // QA: validate only the required fields and include pending tag/email input on submission.
  const handleSave = async (workflowState: WorkflowState, publishNow = false) => {
    if (saving) return
    setError('')
    const missing = !title.trim() ? 'title' : !content.trim() ? 'content' : ''
    if (missing) { setError(`Enter the article ${missing}.`); document.getElementById(`article-${missing}`)?.focus(); return }
    const email = currentCollaboratorEmail.trim().toLowerCase()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Enter a valid collaborator email or clear the field.'); document.getElementById('article-email')?.focus(); return }
    const finalTags = [...new Set([...tags, ...(currentTag.trim() ? [currentTag.trim()] : [])])]
    const finalEmails = [...new Set([...collaboratorEmails, ...(email ? [email] : [])])].filter(e => e !== session?.user?.email?.toLowerCase())

    setSaving(true)
    try {
      const response = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          tags: finalTags,
          collaboratorEmails: finalEmails,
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
        setError(response.status === 401 ? 'Please sign in again before saving.' : result?.error || 'Failed to save article')
      }
    } catch (error) {
      console.error(error)
      setError('Unable to save the article. Please try again.')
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
                id="article-title"
                placeholder="Article Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                className="w-full mb-6 text-4xl font-bold outline-none placeholder-gray-300"
              />

              {/* Content Editor */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Article Content</label>
                <textarea
                  id="article-content"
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
                    list="article-tag-options"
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
                <datalist id="article-tag-options">{tagOptions.map(t => <option key={t} value={t} />)}</datalist>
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
                    id="article-email" list="article-email-options"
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
                <datalist id="article-email-options">{emailOptions.map(t => <option key={t} value={t} />)}</datalist>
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

              {error && <p role="alert" className="text-sm text-red-700 mb-3">{error}</p>}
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
