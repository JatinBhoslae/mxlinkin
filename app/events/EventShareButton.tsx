'use client'

import { useId, useRef, useState, type ReactNode } from 'react'

export function EventShareButton({ eventId, title, className, children }: {
  eventId: string
  title: string
  className: string
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  const [shareUrl, setShareUrl] = useState('')

  const recordShare = () => {
    void fetch(`/api/events/${eventId}/share`, { method: 'POST' }).catch(() => {})
  }

  async function openShareOptions() {
    const url = new URL(`/events/${eventId}`, window.location.origin).href

    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        recordShare()
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }

    setShareUrl(url)
    dialog.current?.showModal()
  }

  return (
    <>
      <button type="button" onClick={openShareOptions} className={className} title="Share event" aria-label="Share event">
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        className="fixed inset-0 m-auto w-11/12 max-w-sm rounded-2xl bg-white p-6 text-gray-900 shadow-xl backdrop:bg-black/40"
      >
        <h2 id={headingId} className="text-lg font-semibold">Share event</h2>
        <div className="mt-4 grid gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={recordShare}
            className="rounded-lg border border-gray-300 px-4 py-2 font-medium hover:bg-gray-50"
          >
            WhatsApp
          </a>
          <a
            href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(shareUrl)}`}
            onClick={recordShare}
            className="rounded-lg border border-gray-300 px-4 py-2 font-medium hover:bg-gray-50"
          >
            Email
          </a>
        </div>
        <form method="dialog" className="mt-4 flex justify-end">
          <button className="rounded-full px-4 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50">
            Close
          </button>
        </form>
      </dialog>
    </>
  )
}
