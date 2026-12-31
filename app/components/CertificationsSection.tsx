'use client'

import React, { useState } from 'react'
import { Award, Plus, Edit2, Trash2, Calendar, Link as LinkIcon } from 'lucide-react'

interface Certification {
  id: string,
  name: string,
  issuer: string,
  issueDate: string
  expirationDate?: string
  credentialId?: string
  credentialUrl?: string
}

interface CertificationsSectionProps {
  certifications?: Certification[]
  isOwnProfile?: boolean
  onAddCertification?: () => void
  onEditCertification?: (certification: Certification) => void
  onDeleteCertification?: (id: string) => void
}

export default function CertificationsSection({
  certifications = [],
  isOwnProfile = false,
  onAddCertification,
  onEditCertification,
  onDeleteCertification
}: CertificationsSectionProps) {
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
  }

  const isExpired = (expirationDate?: string): boolean => {
    if (!expirationDate) return false
    return new Date(expirationDate) < new Date()
  }

  const daysUntilExpiry = (expirationDate: string): number => {
    const expiry = new Date(expirationDate)
    const now = new Date()
    return Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  }

  const sortedCerts = [...certifications].sort(
    (a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
  )

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Award className="text-amber-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Certifications</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
            {certifications.length}
          </span>
        </div>
        {isOwnProfile && (
          <button
            onClick={onAddCertification}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            <Plus size={18} />
            Add
          </button>
        )}
      </div>

      {/* Certifications List */}
      {sortedCerts.length > 0 ? (
        <div className="space-y-4">
          {sortedCerts.map(cert => (
            <div
              key={cert.id}
              className={`p-4 border rounded-lg hover:shadow-md transition-shadow ${
                isExpired(cert.expirationDate)
                  ? 'border-red-200 bg-red-50'
                  : 'border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{cert.name}</h3>
                  <p className="text-sm text-gray-600">{cert.issuer}</p>
                </div>
                {isOwnProfile && (
                  <div className="flex gap-2 ml-2">
                    <button
                      onClick={() => onEditCertification?.(cert)}
                      className="p-2 text-gray-500 hover:text-blue-600 rounded hover:bg-gray-100"
                      title="Edit"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => onDeleteCertification?.(cert.id)}
                      className="p-2 text-gray-500 hover:text-red-600 rounded hover:bg-gray-100"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Issue Date */}
              <div className="flex items-center gap-1 text-sm text-gray-600 mb-2">
                <Calendar size={14} />
                Issued {formatDate(cert.issueDate)}
              </div>

              {/* Expiration */}, {cert.expirationDate && (
                <div
                  className={`text-sm mb-2 ${
                    isExpired(cert.expirationDate)
                      ? 'text-red-600 font-medium'
                      : 'text-gray-600'
                  }`}
                >
                  Expires{isExpired(cert.expirationDate) ? 'd' : ''}{' '}, {formatDate(cert.expirationDate)}, {!isExpired(cert.expirationDate) && daysUntilExpiry(cert.expirationDate) < 90 && (
                    <span className="ml-2 text-amber-600">
                      ({daysUntilExpiry(cert.expirationDate)} days left)
                    </span>
                  )}
                </div>
              )}, {/* Credential Link */}, {cert.credentialUrl && (
                <a
                  href={cert.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 mb-2"
                >
                  <LinkIcon size={14} />
                  View credential
                </a>
              )}, {/* Credential ID */}, {cert.credentialId && (
                <p className="text-xs text-gray-500 font-mono">ID: {cert.credentialId}</p>
              )}, {/* Expired Badge */}, {isExpired(cert.expirationDate) && (
                <div className="mt-3 inline-block">
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full font-medium">
                    Expired
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <Award className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">
            {isOwnProfile
              ? 'Add certifications to highlight your professional achievements'
              : 'This person has no certifications listed yet'}
          </p>
          {isOwnProfile && (
            <button
              onClick={onAddCertification}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Add your first certification
            </button>
          )}
        </div>
      )}

      {/* Info Box for own profile */}
      {isOwnProfile && certifications.length === 0 && (
        <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
          <p className="text-sm text-amber-900">
            Certifications and professional credentials demonstrate your expertise and commitment to professional development.
          </p>
        </div>
      )}
    </div>
  )
}
