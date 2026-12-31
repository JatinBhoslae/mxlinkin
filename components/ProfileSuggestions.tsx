'use client'
import { useEffect, useState } from 'react'
export const LOCATIONS = ['Mumbai, Maharashtra, India','Navi Mumbai, Maharashtra, India','Pune, Maharashtra, India','Thane, Maharashtra, India','Bengaluru, Karnataka, India','Hyderabad, Telangana, India','Delhi, India','Chennai, Tamil Nadu, India','Kolkata, West Bengal, India','Ahmedabad, Gujarat, India','San Francisco, California, USA','New York, USA','London, United Kingdom','Singapore','Dubai, United Arab Emirates','Toronto, Canada']
export const TITLES = ['Software Developer','Software Engineer','Frontend Developer','Backend Developer','Full Stack Developer','JavaScript Developer','React Developer','Product Manager','Data Analyst','Data Scientist','UX Designer','Project Manager','Software Developer Intern','Web Developer','QA Engineer','DevOps Engineer','Business Analyst','Student']
export function ProfileSuggestions({ kind, id, query = '' }: { kind: 'location' | 'title' | 'company'; id: string; query?: string }) {
  const [companies, setCompanies] = useState<string[]>([])
  useEffect(() => {
    if (kind !== 'company') return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      fetch(`/api/companies?q=${encodeURIComponent(query)}&limit=15`, { signal: controller.signal }).then(r => r.ok ? r.json() : { companies: [] }).then(data => { if (!controller.signal.aborted) setCompanies((data.companies || []).map((v: { name: string }) => v.name)) }).catch(() => {})
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [kind, query])
  return <datalist id={id}>{(kind === 'location' ? LOCATIONS : kind === 'title' ? TITLES : companies).map(v => <option key={v} value={v} />)}</datalist>
}
