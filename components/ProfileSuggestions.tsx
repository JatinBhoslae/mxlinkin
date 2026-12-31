'use client'
// QA remediation: directory and catalogue autocomplete.
import { useEffect, useState } from 'react'
import { DEGREES, STUDY_FIELDS, SCHOOLS } from '@/lib/profile-catalog'
export const LOCATIONS = ['Mumbai, Maharashtra, India','Navi Mumbai, Maharashtra, India','Pune, Maharashtra, India','Thane, Maharashtra, India','Bengaluru, Karnataka, India','Hyderabad, Telangana, India','Delhi, India','Chennai, Tamil Nadu, India','Kolkata, West Bengal, India','Ahmedabad, Gujarat, India','San Francisco, California, USA','New York, USA','London, United Kingdom','Singapore','Dubai, United Arab Emirates','Toronto, Canada']
export const TITLES = ['Software Developer','Software Engineer','Frontend Developer','Backend Developer','Full Stack Developer','JavaScript Developer','React Developer','Product Manager','Data Analyst','Data Scientist','UX Designer','Project Manager','Software Developer Intern','Web Developer','QA Engineer','DevOps Engineer','Business Analyst','Student']
// QA: combine directory-backed companies with starter suggestions and education catalogues.
export function ProfileSuggestions({ kind, id, query = '' }: { kind: 'location' | 'title' | 'company' | 'school' | 'degree' | 'field' | 'year'; id: string; query?: string }) {
  const [companies, setCompanies] = useState<string[]>([])
  useEffect(() => {
    if (kind !== 'company' || !query.trim()) {setCompanies([]);return}
    const controller = new AbortController()
    const timer = setTimeout(() => {
      fetch(`/api/companies?q=${encodeURIComponent(query)}&limit=15`, { signal: controller.signal }).then(r => r.ok ? r.json() : { companies: [] }).then(data => { if (!controller.signal.aborted) setCompanies((data.companies || []).map((v: { name: string }) => v.name)) }).catch(() => {})
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [kind, query])
  const options = kind === 'location' ? LOCATIONS : kind === 'title' ? TITLES : kind === 'school' ? SCHOOLS : kind === 'degree' ? DEGREES : kind === 'field' ? STUDY_FIELDS : kind === 'year' ? Array.from({length: 100}, (_, i) => String(new Date().getFullYear() + 15 - i)) : [...new Set([...companies, ...['Microsoft','Google','Amazon','Apple','IBM','Tata Consultancy Services','Infosys','Wipro','Accenture','Capgemini','Miracuves Solutions','Deloitte','Oracle','Meta','Adobe']])];
  return <datalist id={id}>{options.filter(v => query.trim() !== '' && v.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 100).map(v => <option key={v} value={v} />)}</datalist>
}
