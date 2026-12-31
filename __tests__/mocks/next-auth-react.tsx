import React from 'react'

type SessionType = {
  user?: {
    name?: string | null
    email?: string | null
    image?: string | null
  }
  expires?: string
}

export function SessionProvider({ children }: { children: React.ReactNode; session?: SessionType }) {
  return <>{children}</>
}

export function useSession() {
  return {
    data: null,
    status: 'unauthenticated' as const,
    update: async () => null,
  }
}

export async function signIn() {
  return { ok: true, error: null }
}

export async function signOut() {
  return { url: '/' }
}

export function getSession() {
  return Promise.resolve(null)
}
