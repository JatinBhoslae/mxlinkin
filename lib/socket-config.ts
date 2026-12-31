const DEFAULT_SOCKET_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3069',
  'https://localhost:3069',
]

function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/$/, '')
}

function isHttpOrigin(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

export function getClientSocketBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin
  }

  const fromEnv = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
  ].find((value) => typeof value === 'string' && value.length > 0)

  return normalizeOrigin(fromEnv || 'http://localhost:3069')
}

export function getSocketCorsOrigins(): string[] {
  const origins = new Set(DEFAULT_SOCKET_ORIGINS)

  const envCandidates = [
    process.env.NEXTAUTH_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.CORS_ORIGINS,
  ]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .flatMap((value) => value.split(','))

  for (const candidate of envCandidates) {
    const origin = normalizeOrigin(candidate)
    if (!isHttpOrigin(origin)) continue

    origins.add(origin)

    if (origin.startsWith('https://localhost:')) {
      origins.add(origin.replace('https://', 'http://'))
    }
  }

  return Array.from(origins)
}