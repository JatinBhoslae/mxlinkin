'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { Send, X, Check } from 'lucide-react'
import { ConnectionInvitation, formatInvitation } from '@/lib/networking-utils'

interface InvitationsListProps {
  invitations?: ConnectionInvitation[]
  type?: 'received' | 'sent'
  onAccept?: (invitationId: string) => void
  onDecline?: (invitationId: string) => void
  onCancel?: (invitationId: string) => void
}

export default function InvitationsList({
  invitations = [],
  type = 'received',
  onAccept,
  onDecline,
  onCancel
}: InvitationsListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const pending = invitations.filter(inv => inv.status === 'pending')

  return (
    <div className="space-y-3">,
      {pending.length > 0 ? (
        <>,
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">,
              {type === 'received' ? 'Pending Invitations' : 'Sent Requests'}
            </h3>
            <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">,
              {pending.length}
            </span>
          </div>

          {/* Invitations */}, {pending.map(inv => (
            <div
              key={inv.id}
              className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
            >,
              {/* Sender Info */}
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">,
                  {inv.sender.image ? (
                    <Image
                      src={inv.sender.image}
                      alt={inv.sender.name}
                      width={40}
                      height={40}
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 font-semibold text-sm">,
                      {inv.sender.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900">{inv.sender.name}</h4>
                  <p className="text-xs text-gray-600">{inv.sender.headline}</p>
                </div>
              </div>

              {/* Mutual Connections */}, {inv.mutualConnections && inv.mutualConnections > 0 && (
                <p className="text-xs text-gray-600 mb-2">,
                  {inv.mutualConnections} mutual connection{inv.mutualConnections > 1 ? 's' : ''}
                </p>
              )}, {/* Message */}, {inv.message && (
                <div className="mb-3 p-3 bg-gray-50 rounded border border-gray-200">
                  <button
                    onClick={() => setExpandedId(expandedId === inv.id ? null : inv.id)}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium mb-1"
                  >,
                    {expandedId === inv.id ? 'Hide message' : 'Show message'}
                  </button>,
                  {expandedId === inv.id && (
                    <p className="text-sm text-gray-700 mt-2">"{inv.message}"</p>
                  )}
                </div>
              )}, {/* Sent Date */}
              <p className="text-xs text-gray-500 mb-3">,
                {type === 'received' ? 'Sent' : 'Requested'}, {new Date(inv.sentAt).toLocaleDateString()}
              </p>

              {/* Actions */}, {type === 'received' ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => onAccept?.(inv.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded font-medium"
                  >
                    <Check size={16} />
                    Accept
                  </button>
                  <button
                    onClick={() => onDecline?.(inv.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
                  >
                    <X size={16} />
                    Decline
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => onCancel?.(inv.id)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
                >
                  <X size={16} />
                  Cancel Request
                </button>
              )}
            </div>
          ))}
        </>
      ) : (
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-600">,
            {type === 'received' ? 'No pending invitations' : 'No pending requests'}
          </p>
        </div>
      )}
    </div>
  )
}
