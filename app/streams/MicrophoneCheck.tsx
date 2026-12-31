'use client'

import { useEffect, useRef, useState } from 'react'
import { captureLiveMicrophone, listLiveMicrophones } from '@/lib/live-microphone'

export function MicrophoneCheck({ disabled, deviceId, onDeviceChange, onActiveChange }: {
  disabled: boolean
  deviceId: string
  onDeviceChange: (id: string) => void
  onActiveChange: (active: boolean) => void
}) {
  const stopCheck = useRef<(() => void) | null>(null)
  const [active, setActive] = useState(false)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [level, setLevel] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => () => {
    stopCheck.current?.()
    onActiveChange(false)
  }, [onActiveChange])

  function stop() {
    stopCheck.current?.()
    stopCheck.current = null
    setActive(false)
    onActiveChange(false)
    setLevel(0)
  }

  async function start() {
    if (stopCheck.current) return
    let context: AudioContext | undefined
    let stream: MediaStream | undefined
    let timer: ReturnType<typeof setInterval> | undefined
    let stopped = false
    stopCheck.current = () => {
      stopped = true
      clearInterval(timer)
      stream?.getTracks().forEach(track => track.stop())
      if (context && context.state !== 'closed') void context.close().catch(() => {})
    }
    setError('')
    setActive(true)
    onActiveChange(true)

    try {
      context = new AudioContext()
      const resumed = context.resume()
      void resumed.catch(() => {})
      stream = await captureLiveMicrophone(false, deviceId || undefined)
      if (stopped) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      await resumed
      if (stopped) return

      const analyser = context.createAnalyser()
      const source = context.createMediaStreamSource(stream)
      // Read input levels without connecting the microphone to the speakers.
      source.connect(analyser)
      const samples = new Float32Array(analyser.fftSize)
      timer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples)
        const energy = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length
        setLevel(Math.min(100, Math.round(Math.sqrt(energy) * 300)))
      }, 100)

      void navigator.mediaDevices.enumerateDevices().then(inputs => {
        if (!stopped) setDevices(listLiveMicrophones(inputs))
      }).catch(() => {})
    } catch (error) {
      if (stopped) return
      stop()
      setError(error instanceof Error && !(error instanceof DOMException)
        ? error.message
        : 'Could not check the microphone. Check browser permissions and the selected input.')
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-gray-200 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={active ? stop : start}
          className="rounded-full border border-[#0a66c2] px-3 py-1 font-semibold text-[#0a66c2] disabled:opacity-50"
        >
          {active ? 'Stop mic check' : 'Check microphone'}
        </button>
        {devices.length > 0 && (
          <select
            aria-label="Microphone for live stream"
            value={deviceId}
            disabled={disabled || active}
            onChange={event => onDeviceChange(event.target.value)}
            className="max-w-full rounded border border-gray-300 px-2 py-1"
          >
            <option value="">Default microphone</option>
            {devices.map((device, index) => device.deviceId && device.deviceId !== 'default' && (
              <option key={device.deviceId} value={device.deviceId}>{device.label || `Microphone ${index + 1}`}</option>
            ))}
          </select>
        )}
      </div>
      {active && (
        <>
          <meter aria-label="Microphone input level" value={level} max={100} className="w-full" />
          <p className="text-xs text-gray-600">Speak to check the input level. Stop the check when you’re ready to go live.</p>
        </>
      )}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>
  )
}
