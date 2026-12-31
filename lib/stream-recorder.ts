/**
 * Stream Recording Utility
 * Uses MediaRecorder API to record live streams
 */

export interface RecordingOptions {
  mimeType?: string
  videoBitsPerSecond?: number
  audioBitsPerSecond?: number
}

export class StreamRecorder {
  private mediaRecorder: MediaRecorder | null = null
  private recordedChunks: Blob[] = []
  private stream: MediaStream | null = null
  private onDataAvailableCallback?: (chunk: Blob) => void
  private onStopCallback?: (blob: Blob) => void

  constructor(stream: MediaStream, options?: RecordingOptions) {
    this.stream = stream

    // Determine supported MIME type
    const mimeType = this.getSupportedMimeType(options?.mimeType)
    
    const recorderOptions: MediaRecorderOptions = {
      mimeType,
      videoBitsPerSecond: options?.videoBitsPerSecond || 2500000, // 2.5 Mbps
      audioBitsPerSecond: options?.audioBitsPerSecond || 128000,  // 128 kbps
    }

    try {
      this.mediaRecorder = new MediaRecorder(stream, recorderOptions)
      this.setupEventListeners()
    } catch (error) {
      console.error('Failed to create MediaRecorder:', error)
      throw new Error('MediaRecorder not supported or failed to initialize')
    }
  }

  private getSupportedMimeType(preferredType?: string): string {
    const types = [
      preferredType,
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=h264,opus',
      'video/webm',
      'video/mp4',
    ].filter(Boolean) as string[]

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        console.log('Using MIME type:', type)
        return type
      }
    }

    console.warn('No preferred MIME type supported, using default')
    return ''
  }

  private setupEventListeners() {
    if (!this.mediaRecorder) return

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.recordedChunks.push(event.data)
        this.onDataAvailableCallback?.(event.data)
      }
    }

    this.mediaRecorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, {
        type: this.mediaRecorder?.mimeType || 'video/webm',
      })
      this.onStopCallback?.(blob)
    }

    this.mediaRecorder.onerror = (event: Event) => {
      console.error('MediaRecorder error:', event)
    }
  }

  /**
   * Start recording
   * @param timeslice - Optional interval in ms to emit data chunks
   */
  start(timeslice?: number) {
    if (!this.mediaRecorder) {
      throw new Error('MediaRecorder not initialized')
    }

    if (this.mediaRecorder.state === 'recording') {
      console.warn('Recording already in progress')
      return
    }

    this.recordedChunks = []
    this.mediaRecorder.start(timeslice || 1000) // Default: emit chunk every second
    console.log('Recording started')
  }

  /**
   * Stop recording
   */
  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('MediaRecorder not initialized'))
        return
      }

      if (this.mediaRecorder.state === 'inactive') {
        console.warn('Recording not in progress')
        reject(new Error('Recording not in progress'))
        return
      }

      this.onStopCallback = (blob) => {
        console.log('Recording stopped, blob size:', blob.size)
        resolve(blob)
      }

      this.mediaRecorder.stop()
    })
  }

  /**
   * Pause recording
   */
  pause() {
    if (!this.mediaRecorder) return

    if (this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.pause()
      console.log('Recording paused')
    }
  }

  /**
   * Resume recording
   */
  resume() {
    if (!this.mediaRecorder) return

    if (this.mediaRecorder.state === 'paused') {
      this.mediaRecorder.resume()
      console.log('Recording resumed')
    }
  }

  /**
   * Get current recording state
   */
  getState(): RecordingState {
    return (this.mediaRecorder?.state as RecordingState) || 'inactive'
  }

  /**
   * Download recording as file
   */
  downloadRecording(filename: string = 'recording.webm') {
    if (this.recordedChunks.length === 0) {
      console.warn('No recorded data available')
      return
    }

    const blob = new Blob(this.recordedChunks, {
      type: this.mediaRecorder?.mimeType || 'video/webm',
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  /**
   * Get recording as Blob
   */
  getBlob(): Blob | null {
    if (this.recordedChunks.length === 0) {
      return null
    }

    return new Blob(this.recordedChunks, {
      type: this.mediaRecorder?.mimeType || 'video/webm',
    })
  }

  /**
   * Clean up resources
   */
  destroy() {
    if (this.mediaRecorder?.state === 'recording') {
      this.mediaRecorder.stop()
    }
    this.mediaRecorder = null
    this.recordedChunks = []
    this.stream = null
  }

  /**
   * Set callback for data available events
   */
  onDataAvailable(callback: (chunk: Blob) => void) {
    this.onDataAvailableCallback = callback
  }

  /**
   * Set callback for stop event
   */
  onStop(callback: (blob: Blob) => void) {
    this.onStopCallback = callback
  }
}

export type RecordingState = 'inactive' | 'recording' | 'paused'

/**
 * Upload recording to server
 */
export async function uploadRecording(
  blob: Blob,
  metadata: {
    streamId: string
    streamType: 'event' | 'course' | 'broadcast'
    recordingId?: string
    title?: string
    duration?: number
  }
): Promise<{ success: boolean; url?: string; error?: string }> {
  const formData = new FormData()
  const extension = blob.type.startsWith('video/mp4') ? 'mp4' : 'webm'
  formData.append('recording', blob, `${metadata.streamId}.${extension}`)
  formData.append('streamId', metadata.streamId)
  formData.append('streamType', metadata.streamType)
  if (metadata.recordingId) formData.append('recordingId', metadata.recordingId)
  if (metadata.title) formData.append('title', metadata.title)
  if (metadata.duration) formData.append('duration', metadata.duration.toString())

  try {
    const response = await fetch('/api/recordings/upload', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => null)
      return { success: false, error: error?.error || 'Could not save the recording. Try again.' }
    }

    const data = await response.json()
    return { success: true, url: data.url }
  } catch (error) {
    console.error('Upload error:', error)
    return { success: false, error: 'Network error' }
  }
}
