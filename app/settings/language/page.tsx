'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Languages, Plus, Trash2 } from 'lucide-react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

type Proficiency =
  | 'ELEMENTARY'
  | 'LIMITED_WORKING'
  | 'PROFESSIONAL_WORKING'
  | 'FULL_PROFESSIONAL'
  | 'NATIVE_BILINGUAL'

interface ProfileLanguage {
  id: string
  language: string
  proficiency: Proficiency
}

const PROFICIENCY_OPTIONS: Proficiency[] = [
  'ELEMENTARY',
  'LIMITED_WORKING',
  'PROFESSIONAL_WORKING',
  'FULL_PROFESSIONAL',
  'NATIVE_BILINGUAL',
]

export default function LanguageSettingsPage() {
  const [languages, setLanguages] = useState<ProfileLanguage[]>([])
  const [loading, setLoading] = useState(true)
  const [preferredTranslationLanguage, setPreferredTranslationLanguage] = useState('es')
  const [translationSaveStatus, setTranslationSaveStatus] = useState<'saved' | 'error' | null>(null)
  const [newLanguage, setNewLanguage] = useState({ language: '', proficiency: 'PROFESSIONAL_WORKING' as Proficiency })

  const loadLanguages = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/profile/languages')
      const data = await response.json()
      setLanguages(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to fetch profile languages:', error)
      setLanguages([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem('preferredTranslationLanguage')
      if (saved) setPreferredTranslationLanguage(saved)
    } catch {
      setTranslationSaveStatus('error')
    }
    void loadLanguages()
  }, [])

  const addLanguage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLanguage.language.trim()) return

    try {
      const response = await fetch('/api/profile/languages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLanguage),
      })

      if (response.ok) {
        setNewLanguage({ language: '', proficiency: 'PROFESSIONAL_WORKING' })
        await loadLanguages()
      }
    } catch (error) {
      console.error('Failed to add language:', error)
    }
  }

  const removeLanguage = async (languageId: string) => {
    try {
      const response = await fetch(`/api/profile/languages/${languageId}`, { method: 'DELETE' })
      if (response.ok) {
        setLanguages((prev) => prev.filter((item) => item.id !== languageId))
      }
    } catch (error) {
      console.error('Failed to delete language:', error)
    }
  }

  const savePreferredLanguage = () => {
    try {
      localStorage.setItem('preferredTranslationLanguage', preferredTranslationLanguage)
      setTranslationSaveStatus('saved')
    } catch {
      setTranslationSaveStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />
      <main className="mx-auto w-full max-w-3xl px-4 py-4 sm:py-6 space-y-4">
        <header className="bg-white rounded-lg border border-gray-200 p-5">
          <h1 className="text-xl font-semibold text-gray-900 inline-flex items-center gap-2">
            <Languages className="w-5 h-5" />
            Language Preferences
          </h1>
          <p className="text-sm text-gray-600 mt-1">Set your translation preference and manage profile languages.</p>
          <Link href="/settings" className="inline-block mt-2 text-sm font-semibold text-blue-700 hover:text-blue-800">
            Back to Settings
          </Link>
        </header>

        <section className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900">Preferred translation language</h2>
          <p className="mb-3 mt-1 text-sm text-gray-600">
            Applies when you select Translate on a post or Translate article on an article.
          </p>
          <div className="flex items-center gap-2">
            <select
              value={preferredTranslationLanguage}
              onChange={(e) => {
                setPreferredTranslationLanguage(e.target.value)
                setTranslationSaveStatus(null)
              }}
              aria-label="Preferred translation language"
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            >
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="pt">Portuguese</option>
              <option value="it">Italian</option>
              <option value="ja">Japanese</option>
              <option value="ko">Korean</option>
              <option value="zh">Chinese</option>
              <option value="ar">Arabic</option>
              <option value="hi">Hindi</option>
              <option value="ru">Russian</option>
            </select>
            <button
              onClick={savePreferredLanguage}
              className="px-4 py-2 rounded-full bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
            >
              Save
            </button>
          </div>
          {translationSaveStatus === 'saved' && (
            <p role="status" className="mt-2 text-sm text-emerald-700">Translation language saved.</p>
          )}
          {translationSaveStatus === 'error' && (
            <p role="alert" className="mt-2 text-sm text-red-700">Translation preferences require browser storage.</p>
          )}
        </section>

        <section className="bg-white rounded-lg border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Profile languages</h2>

          <form onSubmit={addLanguage} className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-4">
            <input
              value={newLanguage.language}
              onChange={(e) => setNewLanguage((prev) => ({ ...prev, language: e.target.value }))}
              placeholder="Language (e.g., English)"
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            />
            <select
              value={newLanguage.proficiency}
              onChange={(e) => setNewLanguage((prev) => ({ ...prev, proficiency: e.target.value as Proficiency }))}
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            >
              {PROFICIENCY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
            <button type="submit" className="px-4 py-2 rounded-full bg-gray-100 text-gray-800 text-sm font-semibold hover:bg-gray-200 inline-flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>

          {loading ? (
            <p className="text-sm text-gray-600">Loading languages...</p>
          ) : languages.length === 0 ? (
            <p className="text-sm text-gray-600">No profile languages added yet.</p>
          ) : (
            <ul className="space-y-2">
              {languages.map((item) => (
                <li key={item.id} className="flex items-center justify-between border border-gray-100 rounded px-3 py-2">
                  <div>
                    <p className="text-sm text-gray-900 font-medium">{item.language}</p>
                    <p className="text-xs text-gray-500">{item.proficiency.replaceAll('_', ' ')}</p>
                  </div>
                  <button onClick={() => removeLanguage(item.id)} className="px-2 py-1 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100 inline-flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Footer variant="compact" className="pt-2 pb-6" />
      </main>
    </div>
  )
}
