const liveMicrophoneConstraints: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: false,
  channelCount: { ideal: 1 },
}

export function isSystemAudioInput(label: string): boolean {
  return /\b(?:stereo mix|wave out mix|what u hear|monitor of|system audio|loopback)\b/i.test(label)
}

export function listLiveMicrophones(devices: MediaDeviceInfo[]): MediaDeviceInfo[] {
  const inputs = devices.filter(device =>
    device.kind === 'audioinput' && device.deviceId && !isSystemAudioInput(device.label),
  )
  return inputs.filter(device => resolveLiveMicrophoneId(inputs, device.deviceId) === device.deviceId)
}

export function resolveLiveMicrophoneId(devices: MediaDeviceInfo[], deviceId: string): string {
  if (deviceId !== 'default' && deviceId !== 'communications') return deviceId
  const alias = devices.find(device => device.kind === 'audioinput' && device.deviceId === deviceId)
  if (!alias) return deviceId

  const label = alias.label.replace(/^(?:default|communications)\s+-\s+/i, '')
  const physicalInputs = devices.filter(device =>
    device.kind === 'audioinput' && device.deviceId && device.deviceId !== 'default' &&
    device.deviceId !== 'communications' && !isSystemAudioInput(device.label),
  )
  const matches = physicalInputs.filter(device =>
    alias.groupId ? device.groupId === alias.groupId : label !== '' && device.label === label,
  )
  if (matches.length === 1) return matches[0].deviceId
  const labelMatch = matches.filter(device => label !== '' && device.label === label)
  return labelMatch.length === 1 ? labelMatch[0].deviceId : deviceId
}

export async function captureLiveMicrophone(
  video: boolean | MediaTrackConstraints = false,
  deviceId?: string,
): Promise<MediaStream> {
  const audio = deviceId
    ? { ...liveMicrophoneConstraints, deviceId: { exact: deviceId } }
    : liveMicrophoneConstraints
  const stream = await navigator.mediaDevices.getUserMedia({
    video,
    audio,
  })
  const microphone = stream.getAudioTracks()[0]
  if (!microphone || isSystemAudioInput(microphone.label)) {
    stream.getTracks().forEach(track => track.stop())
    throw new Error(microphone
      ? 'The selected input captures system audio. Choose a microphone in your browser or sound settings.'
      : 'No microphone track was captured.')
  }

  // Older DOM typings omit the string-valued echo cancellation modes.
  const echoModes: readonly (boolean | string)[] | undefined = microphone.getCapabilities?.().echoCancellation
  if (echoModes?.includes('all')) {
    const systemEchoConstraints = { ...audio, echoCancellation: { exact: 'all' } }
    try {
      await microphone.applyConstraints(systemEchoConstraints as unknown as MediaTrackConstraints)
    } catch {
      // The track still uses the original browser echo cancellation settings.
    }
  }
  return stream
}
