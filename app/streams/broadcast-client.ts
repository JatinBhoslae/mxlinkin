'use client'

export class BroadcastRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

export function lockBroadcast(id: string): Promise<(() => void) | null> {
  return lockStreamResource(`mx-host-${id}`)
}

export function lockBroadcastSound(id: string): Promise<(() => void) | null> {
  return lockStreamResource(`mx-sound-${id}`)
}

export async function isHostingBroadcast(id: string): Promise<boolean> {
  const locks = await navigator.locks?.query()
  return locks?.held?.some(lock => lock.name === `mx-host-${id}`) ?? false
}

function lockStreamResource(name: string): Promise<(() => void) | null> {
  if (!navigator.locks) return Promise.resolve(null)

  return new Promise(resolve => {
    void navigator.locks.request(name, { ifAvailable: true }, lock => {
      if (!lock) {
        resolve(null)
        return
      }
      return new Promise<void>(release => resolve(release))
    }).catch(() => resolve(null))
  })
}

export async function signal<T>(action: string, data: object): Promise<T> {
  const response = await fetch('/api/streams/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    const fallback = response.status === 401 ? 'Sign in to use live streaming.' :
      response.status === 404 ? 'This broadcast has ended.' :
      response.status === 409 ? 'The broadcast is already running or at capacity.' :
      'Unable to connect to the broadcast.'
    throw new BroadcastRequestError(response.status, typeof payload?.error === 'string' ? payload.error : fallback)
  }
  return response.json()
}

export async function iceConfiguration(): Promise<RTCConfiguration> {
  const response = await fetch('/api/calls/ice-config')
  if (response.status === 401) throw new Error('Your sign-in session has expired. Refresh this page to sign in again.')
  if (!response.ok) throw new Error('Unable to load streaming connection settings.')
  const { iceServers } = await response.json()
  return { iceServers }
}

export async function localSdp(peer: RTCPeerConnection, description: RTCSessionDescriptionInit) {
  await peer.setLocalDescription(description)
  if (peer.iceGatheringState !== 'complete') {
    await new Promise<void>(resolve => {
      const complete = () => {
        clearTimeout(timeout)
        peer.removeEventListener('icegatheringstatechange', check)
        resolve()
      }
      const check = () => {
        if (peer.iceGatheringState === 'complete') complete()
      }
      const timeout = setTimeout(complete, 8000)
      peer.addEventListener('icegatheringstatechange', check)
      check()
    })
  }
  const sdp = peer.localDescription?.sdp
  if (!sdp) throw new Error('Unable to prepare the video connection.')
  return sdp
}
