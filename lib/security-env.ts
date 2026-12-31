/**
 * Environment Security Configuration
 * Validates and enforces security-related environment variables
 */

import { z } from 'zod'

export const securityEnvironmentSchema = z.object({
  // Core authentication
  NEXTAUTH_URL: z.string().url().describe('NextAuth base URL'),
  NEXTAUTH_SECRET: z.string().min(32).describe('NextAuth secret (min 32 chars)'),
  JWT_SECRET: z.string().min(32).describe('JWT signing secret (min 32 chars)'),
  
  // Database
  DATABASE_URL: z.string().url().describe('Primary database URL'),
  DATABASE_REPLICA_URL: z.string().url().optional().describe('Read replica for scaling'),
  
  // OAuth providers
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  MICROSOFT_ENTRA_ID_CLIENT_ID: z.string().optional(),
  MICROSOFT_ENTRA_ID_CLIENT_SECRET: z.string().optional(),
  APPLE_ID: z.string().optional(),
  APPLE_SECRET: z.string().optional(),
  
  // Redis
  REDIS_URL: z.string().url().optional().describe('Redis for caching and rate limiting'),
  
  // Rate limiting
  RATE_LIMIT_FREE: z.string().default('60').transform(Number),
  RATE_LIMIT_PREMIUM: z.string().default('300').transform(Number),
  RATE_LIMIT_BUSINESS: z.string().default('600').transform(Number),
  RATE_LIMIT_SALES_NAV: z.string().default('1000').transform(Number),
  
  // Session security
  SESSION_TIMEOUT: z.string().default('3600').transform(Number).describe('Session timeout in seconds'),
  SESSION_ABSOLUTE_TIMEOUT: z.string().default('2592000').transform(Number).describe('Max session lifetime in seconds'),
  
  // CORS
  CORS_ORIGINS: z.string().optional().describe('Comma-separated list of allowed CORS origins'),
  
  // API security
  ENABLE_API_KEY_AUTH: z.string().default('true').transform(v => v === 'true'),
  REQUIRE_HTTPS: z.string().default('true').transform(v => v === 'true'),
  
  // File upload
  MAX_UPLOAD_SIZE: z.string().default('52428800').transform(Number).describe('Max file upload size in bytes (50MB default)'),
  ALLOWED_UPLOAD_TYPES: z.string().default('image/jpeg,image/png,image/gif,application/pdf'),
  
  // Data encryption
  ENCRYPTION_KEY: z.string().min(32).optional().describe('Key for encrypting sensitive data'),
  
  // Email
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional().transform(v => v ? Number(v) : undefined),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  
  // Sentry
  SENTRY_DSN: z.string().url().optional().describe('Sentry error tracking (server-side)'),
  NEXT_PUBLIC_SENTRY_DSN: z.string().url().optional().describe('Sentry DSN exposed to Next.js runtime'),
  
  // Environment
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
})

export type SecurityEnvironment = z.infer<typeof securityEnvironmentSchema>

/**
 * Validate and parse environment variables
 */
export function validateSecurityEnvironment(): SecurityEnvironment {
  const result = securityEnvironmentSchema.safeParse(process.env)
  
  if (!result.success) {
    const errors = result.error.issues
      .map(issue => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    
    console.error('Security environment validation failed:\n', errors)
    
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Invalid security configuration: ${errors}`)
    }
  }
  
  return result.success ? result.data : ({} as SecurityEnvironment)
}

/**
 * Check security hardening status
 */
export function checkSecurityHardening(env: SecurityEnvironment): {
  passed: boolean
  warnings: string[]
  errors: string[]
} {
  const warnings: string[] = []
  const errors: string[] = []
  
  // Production checks
  if (env.NODE_ENV === 'production') {
    // HTTPS must be required
    if (!env.REQUIRE_HTTPS) {
      errors.push('REQUIRE_HTTPS must be true in production')
    }
    
    // Session timeouts must be reasonable
    if (env.SESSION_TIMEOUT! > 86400) {
      warnings.push('SESSION_TIMEOUT is very long (>24h), consider shorter timeout')
    }
    
    // Encryption key should be set for sensitive data
    if (!env.ENCRYPTION_KEY) {
      warnings.push('ENCRYPTION_KEY not set - sensitive data will not be encrypted')
    }

    if (!env.CORS_ORIGINS || env.CORS_ORIGINS.trim().length === 0) {
      errors.push('CORS_ORIGINS must be configured in production')
    }

    if (env.DATABASE_URL?.includes('localhost') || env.DATABASE_URL?.includes('127.0.0.1')) {
      errors.push('DATABASE_URL points to localhost in production')
    }
    
    // Rate limits should be enforced
    if (env.RATE_LIMIT_FREE! > 1000) {
      warnings.push('Free tier rate limit is very generous, consider lower values')
    }
  }
  
  // General checks
  if (env.NEXTAUTH_SECRET!.length < 40) {
    warnings.push('NEXTAUTH_SECRET is shorter than recommended (40+ chars)')
  }
  
  if (env.JWT_SECRET!.length < 40) {
    warnings.push('JWT_SECRET is shorter than recommended (40+ chars)')
  }

  if (!env.SENTRY_DSN && !env.NEXT_PUBLIC_SENTRY_DSN) {
    warnings.push('Sentry DSN not configured (SENTRY_DSN or NEXT_PUBLIC_SENTRY_DSN)')
  }
  
  return {
    passed: errors.length === 0,
    warnings,
    errors
  }
}

/**
 * Get security headers configuration
 */
export function getSecurityHeadersConfig() {
  return {
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': getPermissionsPolicy(),
    'Content-Security-Policy': getCSPHeader(),
  }
}

/**
 * Build Permissions-Policy header
 */
function getPermissionsPolicy(): string {
  return [
    'geolocation=()',
    'microphone=()',
    'camera=()',
    'payment=()',
    'usb=()',
    'magnetometer=()',
    'gyroscope=()',
    'accelerometer=()',
  ].join(', ')
}

/**
 * Build Content Security Policy header
 */
function getCSPHeader(): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' *.google.com *.microsoft.com *.apple.com *.stripe.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' *.google.com *.microsoft.com *.apple.com",
    "frame-src 'self' *.google.com *.microsoft.com *.apple.com *.stripe.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')
}

/**
 * Initialize security (run at startup)
 */
export function initializeSecurityConfig() {
  const env = validateSecurityEnvironment()
  const hardening = checkSecurityHardening(env)
  
  // Log warnings but don't fail on them
  if (hardening.warnings.length > 0) {
    console.warn('⚠️  Security warnings:')
    hardening.warnings.forEach(w => console.warn(`  - ${w}`))
  }
  
  // Fail on errors in production
  if (hardening.errors.length > 0) {
    console.error('❌ Security errors:')
    hardening.errors.forEach(e => console.error(`  - ${e}`))
    
    if (process.env.NODE_ENV === 'production') {
      process.exit(1)
    }
  }
  
  if (hardening.errors.length === 0 && hardening.warnings.length === 0) {
    console.log('✅ Security configuration validated successfully')
  }
  
  return env
}
