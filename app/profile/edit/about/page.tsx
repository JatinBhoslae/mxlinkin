'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import {
  Save,
  X,
  Bold,
  Italic,
  List,
  Link as LinkIcon,
  AlertCircle
} from 'lucide-react'

export default function AboutEditPage() {
  const router = useRouter()
  const [isSaving, setIsSaving] = useState(false)
  const [aboutText, setAboutText] = useState(
    'Passionate product manager with 5+ years of experience building scalable products that solve real problems. ' +
    'I specialize in user research, data-driven decision making, and cross-functional collaboration.\n\n' +
    'I\'m particularly interested in:\n' +
    '• AI and machine learning applications in consumer products\n' +
    '• Building inclusive and accessible user experiences\n' +
    '• Mentoring early-career PMs\n\n' +
    'When I\'m not working, you\'ll find me hiking, reading product case studies, or exploring new coffee shops in SF.'
  )

  const wordCount = aboutText.trim().split(/\s+/).length
  const charCount = aboutText.length
  const maxChars = 2600

  const handleSave = async () => {
    setIsSaving(true)
    await new Promise(resolve => setTimeout(resolve, 1500))
    setIsSaving(false)
    alert('About section saved successfully!')
  }

  const insertMarkdown = (before: string, after: string = '') => {
    const textarea = document.getElementById('aboutTextarea') as HTMLTextAreaElement
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = aboutText.substring(start, end)

    const newText =
      aboutText.substring(0, start) +
      before +
      selected +
      after +
      aboutText.substring(end)

    setAboutText(newText)

    // Reset cursor position
    setTimeout(() => {
      textarea.selectionStart = start + before.length
      textarea.selectionEnd = start + before.length + selected.length
      textarea.focus()
    }, 0)
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <main className="flex-1 w-full py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">About Section</h1>
              <p className="text-sm text-gray-600 mt-1">Tell your professional story</p>
            </div>
            <button
              onClick={() => router.back()}
              className="p-2 text-gray-500 hover:bg-gray-200/60 rounded-full transition-colors cursor-pointer"
            >
              <X size={24} />
            </button>
          </div>

          {/* Editor Card */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs">
              {/* Toolbar */}
              <div className="bg-gray-50 border-b border-gray-200 p-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => insertMarkdown('**', '**')}
                    title="Bold"
                    className="p-2 hover:bg-gray-200 rounded transition"
                  >
                    <Bold size={18} className="text-gray-600" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('*', '*')}
                    title="Italic"
                    className="p-2 hover:bg-gray-200 rounded transition"
                  >
                    <Italic size={18} className="text-gray-600" />
                  </button>
                  <div className="w-px bg-gray-300" />
                  <button
                    onClick={() => insertMarkdown('• ', '')}
                    title="Bullet point"
                    className="p-2 hover:bg-gray-200 rounded transition"
                  >
                    <List size={18} className="text-gray-600" />
                  </button>
                  <button
                    onClick={() => insertMarkdown('[Link text]', '(https://)')}
                    title="Link"
                    className="p-2 hover:bg-gray-200 rounded transition"
                  >
                    <LinkIcon size={18} className="text-gray-600" />
                  </button>
                </div>
              </div>

              {/* Textarea */}
              <textarea
                id="aboutTextarea"
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value.slice(0, maxChars))}
                placeholder="Share your professional story, background, interests, and what motivates you..."
                rows={15}
                className="w-full px-6 py-4 border-0 bg-white text-gray-900 focus:ring-0 focus:outline-none resize-none text-base leading-relaxed"
              />

              {/* Footer */}
              <div className="bg-gray-50 border-t border-gray-200 px-6 py-3 flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {wordCount} words • {charCount}/{maxChars} characters
                </span>
                {charCount > maxChars * 0.9 && (
                  <div className="flex items-center gap-2 text-amber-600">
                    <AlertCircle size={16} />
                    Approaching character limit
                  </div>
                )}
              </div>
            </div>

            {/* Tips Section */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-3">Tips for a great About section:</h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li>• <strong>Start with a hook</strong> - Grab attention in the first sentence</li>
                <li>• <strong>Tell your story</strong> - Explain your background and career journey</li>
                <li>• <strong>Highlight expertise</strong> - Share your key skills and areas of focus</li>
                <li>• <strong>Show personality</strong> - Let recruiters know who you are beyond your job</li>
                <li>• <strong>Include interests</strong> - Mention what motivates and interests you</li>
                <li>• <strong>Add a call-to-action</strong> - Invite connections or mention what you&apos;re looking for</li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex gap-3">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 transition font-medium"
              >
                <Save size={20} />
                {isSaving ? 'Saving...' : 'Save About Section'}
              </button>
              <button
                onClick={() => router.back()}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium"
              >
                Cancel
              </button>
            </div>

            {/* Preview Section */}
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Preview</h3>
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs">
                <div className="whitespace-pre-wrap text-gray-700 leading-relaxed text-sm">
                  {aboutText}
                </div>
              </div>
            </div>
          </div>
      </main>
    </div>
  )
}
