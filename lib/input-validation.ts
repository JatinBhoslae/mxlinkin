/**
 * Input Validation & Sanitization
 * - XSS prevention
 * - SQL injection prevention
 * - Data validation schemas
 * - File upload validation
 */

import { z } from 'zod'

/**
 * Sanitize HTML to prevent XSS attacks
 */
export function sanitizeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
}

/**
 * Sanitize for URL usage
 */
export function sanitizeUrl(url: string): string {
  // Remove any non-URL-safe characters
  return encodeURIComponent(url.trim())
}

/**
 * Sanitize user input - remove control characters, limit length
 */
export function sanitizeInput(input: string, maxLength: number = 5000): string {
  let sanitized = input.slice(0, maxLength)
  sanitized = sanitized.replace(/\0/g, '') // Remove null bytes
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove control chars
  return sanitized.trim()
}

/**
 * Validation schemas for common inputs
 */

// User registration/profile
export const userSchema = z.object({
  email: z.string()
    .email('Invalid email address')
    .max(255, 'Email too long')
    .transform(s => s.toLowerCase().trim()),
  
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be less than 128 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/, 'Password must contain at least one special character'),
  
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .transform(s => sanitizeInput(s, 100)),
  
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, dashes, and underscores')
    .optional(),
  
  bio: z.string()
    .max(500, 'Bio too long')
    .transform(s => sanitizeInput(s, 500))
    .optional(),
  
  headline: z.string()
    .max(120, 'Headline too long')
    .transform(s => sanitizeInput(s, 120))
    .optional()
})

// Post creation
export const postSchema = z.object({
  content: z.string()
    .min(1, 'Post content is required')
    .max(3000, 'Post content too long')
    .transform(s => sanitizeInput(s, 3000)),
  
  image: z.string()
    .url('Invalid image URL')
    .optional(),
  
  visibility: z.enum(['PUBLIC', 'CONNECTIONS', 'PRIVATE']).default('PUBLIC'),
  
  scheduledFor: z.date().optional()
})

// Comment creation
export const commentSchema = z.object({
  content: z.string()
    .min(1, 'Comment is required')
    .max(1000, 'Comment too long')
    .transform(s => sanitizeInput(s, 1000)),
  
  postId: z.string()
    .uuid('Invalid post ID')
})

// Message creation
export const messageSchema = z.object({
  content: z.string()
    .min(1, 'Message is required')
    .max(5000, 'Message too long')
    .transform(s => sanitizeInput(s, 5000)),
  
  receiverId: z.string()
    .uuid('Invalid receiver ID'),
  
  conversationId: z.string()
    .uuid('Invalid conversation ID')
    .optional()
})

// Search query
export const searchSchema = z.object({
  query: z.string()
    .min(1, 'Search query is required')
    .max(200, 'Search query too long')
    .transform(s => sanitizeInput(s, 200)),
  
  type: z.enum(['people', 'posts', 'companies', 'jobs', 'all']).default('all'),
  
  limit: z.number()
    .min(1)
    .max(100)
    .default(10),
  
  skip: z.number()
    .min(0)
    .default(0)
})

// Job posting
export const jobSchema = z.object({
  title: z.string()
    .min(5, 'Job title too short')
    .max(100, 'Job title too long')
    .transform(s => sanitizeInput(s, 100)),
  
  description: z.string()
    .min(50, 'Job description too short')
    .max(10000, 'Job description too long')
    .transform(s => sanitizeInput(s, 10000)),
  
  location: z.string()
    .max(100, 'Location too long')
    .transform(s => sanitizeInput(s, 100)),
  
  salary: z.object({
    min: z.number().min(0).optional(),
    max: z.number().min(0).optional(),
    currency: z.string().length(3).optional()
  }).optional(),
  
  type: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE']),
  
  remote: z.boolean().default(false)
})

/**
 * File upload validation
 */
export const fileUploadSchema = z.object({
  filename: z.string()
    .max(255, 'Filename too long')
    .regex(/^[a-zA-Z0-9_\-. ]+$/, 'Invalid filename - only alphanumeric, dash, underscore, dot, and space allowed'),
  
  mimetype: z.string()
    .refine(type => {
      const allowed = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ]
      return allowed.includes(type)
    }, 'File type not allowed'),
  
  size: z.number()
    .max(50 * 1024 * 1024, 'File size exceeds 50MB limit') // 50MB max
})

/**
 * Validate file upload
 */
export function validateFileUpload(file: {
  name: string
  type: string
  size: number
}): { valid: boolean; error?: string } {
  try {
    fileUploadSchema.parse({
      filename: file.name,
      mimetype: file.type,
      size: file.size
    })
    return { valid: true }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.issues[0]?.message }
    }
    return { valid: false, error: 'Invalid file' }
  }
}

/**
 * Validate image dimensions (for profile/cover photos)
 */
export async function validateImageDimensions(
  file: File,
  options: {
    minWidth?: number
    minHeight?: number
    maxWidth?: number
    maxHeight?: number
  } = {}
): Promise<{ valid: boolean; error?: string; width?: number; height?: number }> {
  return new Promise((resolve) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    
    img.onload = () => {
      URL.revokeObjectURL(url)
      
      const { width, height } = img
      const { minWidth = 0, minHeight = 0, maxWidth = 10000, maxHeight = 10000 } = options
      
      if (width < minWidth || height < minHeight) {
        resolve({
          valid: false,
          error: `Image too small (minimum ${minWidth}x${minHeight}px)`,
          width,
          height
        })
      } else if (width > maxWidth || height > maxHeight) {
        resolve({
          valid: false,
          error: `Image too large (maximum ${maxWidth}x${maxHeight}px)`,
          width,
          height
        })
      } else {
        resolve({ valid: true, width, height })
      }
    }
    
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ valid: false, error: 'Invalid image file' })
    }
    
    img.src = url
  })
}

/**
 * Detect and prevent SQL injection patterns
 */
export function detectSqlInjection(input: string): boolean {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/gi,
    /(;|\-\-|\/\*|\*\/)/g,
    /(\bOR\b.*=.*)/gi,
    /(\bAND\b.*=.*)/gi,
    /(UNION.*SELECT)/gi
  ]
  
  return sqlPatterns.some(pattern => pattern.test(input))
}

/**
 * Detect XSS patterns
 */
export function detectXss(input: string): boolean {
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi, // Event handlers like onclick=, onload=
    /<iframe/gi,
    /<object/gi,
    /<embed/gi
  ]
  
  return xssPatterns.some(pattern => pattern.test(input))
}

/**
 * Comprehensive input validation with security checks
 */
export function validateInput(
  input: string,
  options: {
    maxLength?: number
    allowHtml?: boolean
    checkSql?: boolean
    checkXss?: boolean
  } = {}
): { valid: boolean; sanitized: string; errors: string[] } {
  const {
    maxLength = 5000,
    allowHtml = false,
    checkSql = true,
    checkXss = true
  } = options
  
  const errors: string[] = []
  
  // Length check
  if (input.length > maxLength) {
    errors.push(`Input exceeds maximum length of ${maxLength} characters`)
  }
  
  // SQL injection check
  if (checkSql && detectSqlInjection(input)) {
    errors.push('Input contains potential SQL injection patterns')
  }
  
  // XSS check
  if (checkXss && detectXss(input)) {
    errors.push('Input contains potential XSS patterns')
  }
  
  // Sanitize
  let sanitized = sanitizeInput(input, maxLength)
  if (!allowHtml) {
    sanitized = sanitizeHtml(sanitized)
  }
  
  return {
    valid: errors.length === 0,
    sanitized,
    errors
  }
}

/**
 * Validate pagination parameters
 */
export const paginationSchema = z.object({
  limit: z.number()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .default(10),
  
  skip: z.number()
    .min(0, 'Skip must be non-negative')
    .default(0),
  
  sortBy: z.string()
    .max(50)
    .optional(),
  
  sortOrder: z.enum(['asc', 'desc'])
    .default('desc')
})

/**
 * Validate UUID
 */
export function isValidUuid(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

/**
 * Validate email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email) && email.length <= 255
}

/**
 * Validate phone number (international format)
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/
  return phoneRegex.test(phone.replace(/[\s\-()]/g, ''))
}

/**
 * Validate URL
 */
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}
