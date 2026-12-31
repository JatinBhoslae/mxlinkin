'use client'
/* eslint-disable @next/next/no-img-element */

import { MapPin, Briefcase } from 'lucide-react'
import Link from 'next/link'

interface LeadCardProps {
  id: string
  userId: string
  title?: string
  company?: string
  location?: string
  notes?: string
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSED' | 'NURTURING'
  tags: string[]
  lastContactedAt?: string | null
  user?: {
    name?: string | null
    image?: string | null
    email?: string | null
  } | null
}

const statusColors: Record<string, string> = {
  NEW: 'bg-[#eef9f1] text-[#057642]',
  CONTACTED: 'bg-[#eaf4ff] text-[#0a66c2]',
  QUALIFIED: 'bg-[#f3e8ff] text-[#6b21a8]',
  PROPOSED: 'bg-[#fff4e0] text-[#915907]',
  NURTURING: 'bg-[#fff0e6] text-[#b24020]',
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?'
}

export function LeadCard({
  id,
  title,
  company,
  location,
  notes,
  status,
  tags = [],
  lastContactedAt,
  user,
}: LeadCardProps) {
  const name = user?.name || 'Unknown lead'
  const email = user?.email || ''
  const image = user?.image || undefined

  return (
    <div className="bg-white rounded-lg border border-[rgba(0,0,0,0.08)] p-4 hover:shadow-md transition shadow-sm">
      <div className="flex items-start justify-between mb-3 gap-2">
        <div className="flex items-start space-x-3 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#dce6f1] flex-shrink-0 overflow-hidden flex items-center justify-center text-sm font-semibold text-[#0a66c2]">
            {image ? (
              <img src={image} alt={name} className="w-full h-full object-cover" />
            ) : (
              <span>{initials(name)}</span>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-[rgba(0,0,0,0.9)] truncate">{name}</h3>
            {title && <p className="text-sm text-[rgba(0,0,0,0.6)] line-clamp-2">{title}</p>}
            {email && <p className="text-xs text-[rgba(0,0,0,0.45)] truncate">{email}</p>}
          </div>
        </div>
        <span className={`text-[11px] font-semibold px-2 py-1 rounded-full whitespace-nowrap ${statusColors[status] || 'bg-gray-100 text-gray-700'}`}>
          {status}
        </span>
      </div>

      <div className="space-y-1.5 mb-3 text-sm text-[rgba(0,0,0,0.6)]">
        {company && (
          <div className="flex items-center space-x-2 min-w-0">
            <Briefcase className="h-4 w-4 flex-shrink-0 text-[rgba(0,0,0,0.4)]" />
            <span className="truncate">{company}</span>
          </div>
        )}
        {location && (
          <div className="flex items-center space-x-2 min-w-0">
            <MapPin className="h-4 w-4 flex-shrink-0 text-[rgba(0,0,0,0.4)]" />
            <span className="truncate">{location}</span>
          </div>
        )}
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-block bg-[#f3f2ef] text-[rgba(0,0,0,0.7)] px-2 py-0.5 rounded-full text-xs"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {notes && (
        <p className="text-sm text-[rgba(0,0,0,0.7)] mb-3 p-2 bg-[#f3f2ef] rounded line-clamp-2">
          {notes}
        </p>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-[rgba(0,0,0,0.06)]">
        <span className="text-xs text-[rgba(0,0,0,0.45)]">
          {lastContactedAt
            ? `Last contact: ${new Date(lastContactedAt).toLocaleDateString()}`
            : 'No contact yet'}
        </span>
        <Link
          href={`/sales/leads?leadId=${id}`}
          className="text-[#0a66c2] hover:text-[#004182] text-sm font-semibold"
        >
          View details →
        </Link>
      </div>
    </div>
  )
}
