import jwt from 'jsonwebtoken'

const SECRET = process.env.JWT_SECRET
const FALLBACK_SECRET = 'dev-only-secret-do-not-use-in-production'
let hasWarnedMissingSecret = false

function getJwtSecret(): string {
  if (SECRET) return SECRET
  if (!hasWarnedMissingSecret) {
    hasWarnedMissingSecret = true
    console.warn('JWT_SECRET is not set; JWT auth fallback is disabled.')
  }
  return FALLBACK_SECRET
}

export interface JWTPayload {
  userId: string
  email: string
  iat: number
  exp: number
}

export interface RefreshTokenPayload {
  userId: string
  type: 'refresh'
  iat: number
  exp: number
}

export function generateToken(userId: string, email: string): string {
  return jwt.sign(
    { userId, email },
    getJwtSecret(),
    { expiresIn: '30d' }
  )
}

export function verifyToken(token: string): JWTPayload | null {
  if (!SECRET) return null
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256', 'HS384', 'HS512']
    })
    if (typeof decoded === 'string' || decoded.type === 'refresh' ||
        typeof decoded.userId !== 'string' || !decoded.userId ||
        typeof decoded.email !== 'string' || !decoded.email ||
        typeof decoded.iat !== 'number' || typeof decoded.exp !== 'number') return null
    return { userId: decoded.userId, email: decoded.email, iat: decoded.iat, exp: decoded.exp }
  } catch {
    return null
  }
}

export function generateRefreshToken(userId: string): string {
  return jwt.sign(
    { userId, type: 'refresh' },
    getJwtSecret(),
    { expiresIn: '90d' }
  )
}

export function verifyRefreshToken(token: string): RefreshTokenPayload | null {
  if (!SECRET) return null
  try {
    const payload = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256', 'HS384', 'HS512']
    })
    if (typeof payload === 'string' || payload.type !== 'refresh' ||
        typeof payload.userId !== 'string' || !payload.userId ||
        typeof payload.iat !== 'number' || typeof payload.exp !== 'number') {
      return null
    }
    return { userId: payload.userId, type: 'refresh', iat: payload.iat, exp: payload.exp }
  } catch {
    return null
  }
}
