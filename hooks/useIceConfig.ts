'use client'

import { useState, useEffect } from 'react'

interface IceServer {
  urls: string | string[]
  username?: string
  credential?: string
}

interface IceConfig {
  iceServers: IceServer[]
  iceTransportPolicy: RTCIceTransportPolicy
  turnEnabled: boolean
}

const FALLBACK_CONFIG: IceConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  iceTransportPolicy: 'all',
  turnEnabled: false,
}

export function useIceConfig() {
  const [iceConfig, setIceConfig] = useState<IceConfig>(FALLBACK_CONFIG)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/calls/ice-config')
      .then((res) => (res.ok ? res.json() : FALLBACK_CONFIG))
      .then((data: IceConfig) => setIceConfig(data))
      .catch(() => setIceConfig(FALLBACK_CONFIG))
      .finally(() => setLoading(false))
  }, [])

  return { iceConfig, loading }
}
