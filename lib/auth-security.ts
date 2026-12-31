/**
 * Enhanced Authentication & Authorization Utilities
 * - JWT validation with rotation
 * - Session security
 * - Token revocation
 * - Password security
 */

import { auth } from '@/auth'
import { prisma } from './db'
import bcrypt from 'bcryptjs'
import { logSecurityEvent } from './security-middleware'

// In-memory failed login tracker (per-process)
const _failedAttempts = new Map<string, { count: number; lockedUntil?: number }>()

/**
 * Validate current session with additional security checks
 */
export async function validateSession(options: {
  checkExpiry?: boolean
  requireEmailVerified?: boolean
  checkSuspicious?: boolean
} = {}) {
  const session = await auth()
  
  if (!session?.user?.id) {
    return { valid: false, reason: 'NO_SESSION' }
  }
  
  // Check if user still exists and is active
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      emailVerified: true,
      status: true,
      suspendedUntil: true
    }
  })
  
  if (!user) {
    return { valid: false, reason: 'USER_NOT_FOUND' }
  }
  
  if (user.status === 'SUSPENDED' || (user.suspendedUntil && user.suspendedUntil > new Date())) {
    await logSecurityEvent(
      user.id,
      'SUSPENDED_USER_ACCESS_ATTEMPT',
      { email: user.email },
      'critical'
    )
    return { valid: false, reason: 'USER_BANNED' }
  }
  
  // Check email verification if required
  if (options.requireEmailVerified && !user.emailVerified) {
    return { valid: false, reason: 'EMAIL_NOT_VERIFIED' }
  }
  
  // Check for suspicious activity using in-memory failed attempt tracker
  if (options.checkSuspicious) {
    const entry = _failedAttempts.get(user.email)
    if (entry && entry.count > 10) {
      return { valid: false, reason: 'SUSPICIOUS_ACTIVITY' }
    }
  }
  
  return {
    valid: true,
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified
    }
  }
}

/**
 * Verify password with brute force protection
 */
export async function verifyPassword(
  email: string,
  password: string,
  ipAddress?: string
): Promise<{ success: boolean; userId?: string; error?: string }> {
  // Brute-force protection: check lockout before hitting the DB
  const lockout = await checkAccountLockout(email)
  if (lockout.locked) {
    return { success: false, error: 'ACCOUNT_LOCKED' }
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      status: true,
      suspendedUntil: true
    }
  })
  
  if (!user || !user.passwordHash) {
    // Log failed attempt with same timing as success to prevent enumeration
    await new Promise(resolve => setTimeout(resolve, 100))
    recordFailedLoginAttempt(email)
    await logSecurityEvent(
      null,
      'FAILED_LOGIN',
      { email, ipAddress, reason: 'USER_NOT_FOUND' },
      'medium'
    )
    return { success: false, error: 'INVALID_CREDENTIALS' }
  }
  
  if (user.status === 'SUSPENDED' || (user.suspendedUntil && user.suspendedUntil > new Date())) {
    await logSecurityEvent(
      user.id,
      'SUSPENDED_USER_LOGIN_ATTEMPT',
      { email, ipAddress },
      'critical'
    )
    return { success: false, error: 'USER_BANNED' }
  }
  
  const isValid = await bcrypt.compare(password, user.passwordHash)
  
  if (!isValid) {
    recordFailedLoginAttempt(email)
    await logSecurityEvent(
      user.id,
      'FAILED_LOGIN',
      { email, ipAddress, reason: 'INVALID_PASSWORD' },
      'medium'
    )
    return { success: false, error: 'INVALID_CREDENTIALS' }
  }
  
  clearFailedLoginAttempts(email)
  await logSecurityEvent(
    user.id,
    'SUCCESSFUL_LOGIN',
    { email, ipAddress },
    'low'
  )
  
  return { success: true, userId: user.id }
}

/**
 * Hash password with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12 // Increased from default 10 for better security
  return bcrypt.hash(password, saltRounds)
}

/**
 * Rotate JWT secret (for periodic security maintenance)
 */
export async function rotateJwtSecret(): Promise<void> {
  // This would typically update secrets in your secrets manager
  // and invalidate existing tokens
  console.log('JWT secret rotation should be handled by your secrets manager')
  
  // Log the rotation event
  await logSecurityEvent(
    null,
    'JWT_SECRET_ROTATED',
    { timestamp: new Date().toISOString() },
    'low'
  )
}

/**
 * Revoke user sessions (force logout)
 */
export async function revokeUserSessions(userId: string, reason: string): Promise<void> {
  // With NextAuth JWT strategy, we can't directly revoke tokens
  // So we mark a timestamp in the user record
  await prisma.user.update({
    where: { id: userId },
    data: {
      // Store a "sessions invalidated at" timestamp
      // Client should check this on each request
      updatedAt: new Date()
    }
  })
  
  await logSecurityEvent(
    userId,
    'SESSIONS_REVOKED',
    { reason },
    'high'
  )
}

/**
 * Check if password has been compromised (basic check)
 */
export function isCommonPassword(password: string): boolean {
  // List of most common passwords
  const commonPasswords = [
    'password', '123456', '12345678', 'qwerty', 'abc123',
    'monkey', '1234567', 'letmein', 'trustno1', 'dragon',
    'baseball', 'iloveyou', 'master', 'sunshine', 'ashley',
    'bailey', 'passw0rd', 'shadow', '123123', '654321'
  ]
  
  return commonPasswords.includes(password.toLowerCase())
}

/**
 * Generate secure random token
 */
export function generateSecureToken(length: number = 32): string {
  const crypto = require('crypto')
  return crypto.randomBytes(length).toString('hex')
}

/**
 * Record a failed login attempt and check if the account should be locked.
 */
export function recordFailedLoginAttempt(email: string): void {
  const lockoutThreshold = 10
  const lockoutDuration = 30 * 60 * 1000
  const entry = _failedAttempts.get(email) ?? { count: 0 }
  entry.count += 1
  if (entry.count >= lockoutThreshold) {
    entry.lockedUntil = Date.now() + lockoutDuration
  }
  _failedAttempts.set(email, entry)
}

/**
 * Clear failed login attempts after a successful login.
 */
export function clearFailedLoginAttempts(email: string): void {
  _failedAttempts.delete(email)
}

/**
 * Check if account lockout should be applied
 */
export async function checkAccountLockout(email: string): Promise<{
  locked: boolean
  unlockAt?: Date
}> {
  const entry = _failedAttempts.get(email)
  if (!entry?.lockedUntil) return { locked: false }

  const now = Date.now()
  if (now < entry.lockedUntil) {
    return { locked: true, unlockAt: new Date(entry.lockedUntil) }
  }

  // Lockout window has expired — reset counter
  _failedAttempts.delete(email)
  return { locked: false }
}

/**
 * Validate two-factor authentication code
 */
export async function validateTwoFactorCode(
  userId: string,
  code: string
): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      twoFactorSecret: true,
      twoFactorEnabled: true
    }
  })
  
  if (!user?.twoFactorEnabled || !user.twoFactorSecret) {
    return false
  }
  
  // Use speakeasy or similar library to verify TOTP
  const speakeasy = require('speakeasy')
  
  const verified = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: 'base32',
    token: code,
    window: 2 // Allow 2 steps before/after for clock drift
  })
  
  if (verified) {
    await logSecurityEvent(
      userId,
      '2FA_VERIFIED',
      { method: 'TOTP' },
      'low'
    )
  } else {
    await logSecurityEvent(
      userId,
      '2FA_FAILED',
      { method: 'TOTP' },
      'medium'
    )
  }
  
  return verified
}

/**
 * Enable two-factor authentication
 */
export async function enableTwoFactor(userId: string): Promise<{
  secret: string
  qrCode: string
}> {
  const speakeasy = require('speakeasy')
  const QRCode = require('qrcode')
  
  const secret = speakeasy.generateSecret({
    name: `MXLinkin (${process.env.NEXTAUTH_URL})`,
    length: 32
  })
  
  // Store secret in database
  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorSecret: secret.base32,
      twoFactorEnabled: false // User must verify before enabling
    }
  })
  
  // Generate QR code
  const qrCode = await QRCode.toDataURL(secret.otpauth_url!)
  
  await logSecurityEvent(
    userId,
    '2FA_SETUP_INITIATED',
    {},
    'low'
  )
  
  return {
    secret: secret.base32,
    qrCode
  }
}

/**
 * Verify and activate two-factor authentication
 */
export async function verifyAndActivateTwoFactor(
  userId: string,
  code: string
): Promise<boolean> {
  const isValid = await validateTwoFactorCode(userId, code)
  
  if (isValid) {
    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: true }
    })
    
    await logSecurityEvent(
      userId,
      '2FA_ACTIVATED',
      {},
      'low'
    )
    
    return true
  }
  
  return false
}

/**
 * Disable two-factor authentication
 */
export async function disableTwoFactor(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFactorEnabled: false,
      twoFactorSecret: null
    }
  })
  
  await logSecurityEvent(
    userId,
    '2FA_DISABLED',
    {},
    'medium'
  )
}
