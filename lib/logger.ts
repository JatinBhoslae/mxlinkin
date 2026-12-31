/**
 * Error Logging & Monitoring Utility
 * Centralized error handling and logging for production
 */

import { z } from 'zod'

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug'
}

export interface LogContext {
  userId?: string
  requestId?: string
  timestamp: Date
  level: LogLevel
  message: string
  error?: Error
  metadata?: Record<string, any>
  stackTrace?: string
}

export class Logger {
  private context: Partial<LogContext> = {}
  private isDevelopment = process.env.NODE_ENV === 'development'
  private logLevel = process.env.LOG_LEVEL || 'info'

  setContext(context: Partial<LogContext>): void {
    this.context = { ...this.context, ...context }
  }

  clearContext(): void {
    this.context = {}
  }

  protected log(level: LogLevel, message: string, error?: Error, metadata?: Record<string, any>): void {
    const logEntry: LogContext = {
      ...this.context,
      timestamp: new Date(),
      level,
      message,
      error,
      metadata,
      stackTrace: error?.stack
    }

    // Console output (development)
    if (this.isDevelopment) {
      const color = this.getConsoleColor(level)
      console.log(`${color}[${level.toUpperCase()}]${'\x1b[0m'} ${message}`, metadata || error || '')
    }

    // Send to monitoring service (production)
    if (!this.isDevelopment && level === LogLevel.ERROR) {
      this.sendToMonitoring(logEntry)
    }

    // Local file logging (optional)
    this.writeToFile(logEntry)
  }

  error(message: string, error?: Error, metadata?: Record<string, any>): void {
    this.log(LogLevel.ERROR, message, error, metadata)
  }

  warn(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, undefined, metadata)
  }

  info(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, undefined, metadata)
  }

  debug(message: string, metadata?: Record<string, any>): void {
    if (this.isDevelopment) {
      this.log(LogLevel.DEBUG, message, undefined, metadata)
    }
  }

  logRequest(method: string, path: string, statusCode: number, duration: string, userId?: string): void {
    const level = statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO
    this.log(level, `${method} ${path}`, undefined, {
      statusCode,
      duration,
      ...(userId && { userId })
    })
  }

  private getConsoleColor(level: LogLevel): string {
    switch (level) {
      case LogLevel.ERROR:
        return '\x1b[31m' // Red
      case LogLevel.WARN:
        return '\x1b[33m' // Yellow
      case LogLevel.INFO:
        return '\x1b[36m' // Cyan
      case LogLevel.DEBUG:
        return '\x1b[35m' // Magenta
      default:
        return '\x1b[0m' // Reset
    }
  }

  private sendToMonitoring(logEntry: LogContext): void {
    // Structured JSON log to stdout for ingestion by log aggregators / Datadog / Sentry
    if (process.env.SENTRY_DSN) {
      // Dynamic import avoids hard build-time dependency
      import('@sentry/nextjs').then((Sentry) => {
        if (logEntry.error) {
          Sentry.captureException(logEntry.error, {
            extra: logEntry.metadata,
            tags: {
              userId: logEntry.userId,
              requestId: logEntry.requestId,
            },
          })
        } else {
          Sentry.captureMessage(logEntry.message, {
            level: 'error',
            extra: logEntry.metadata,
          })
        }
      }).catch(() => {/* sentry not installed, skip */})
    } else {
      // Fallback: structured JSON to stderr for log aggregators
      process.stderr.write(
        JSON.stringify({
          level: logEntry.level,
          message: logEntry.message,
          timestamp: logEntry.timestamp.toISOString(),
          userId: logEntry.userId,
          requestId: logEntry.requestId,
          error: logEntry.error
            ? { name: logEntry.error.name, message: logEntry.error.message }
            : undefined,
          metadata: logEntry.metadata,
        }) + '\n'
      )
    }
  }

  private writeToFile(logEntry: LogContext): void {
    const logPath = process.env.LOG_FILE_PATH
    if (!logPath) return
    try {
      // Dynamic require so fs is not bundled in edge runtimes
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('fs') as typeof import('fs')
      const line = JSON.stringify({
        level: logEntry.level,
        message: logEntry.message,
        timestamp: logEntry.timestamp.toISOString(),
        userId: logEntry.userId,
        requestId: logEntry.requestId,
        metadata: logEntry.metadata,
      }) + '\n'
      fs.appendFileSync(logPath, line, 'utf8')
    } catch {
      // File logging is best-effort — never crash the app
    }
  }
}

export const logger = new Logger()

// Custom error classes
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
    public metadata?: Record<string, any>
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export class ValidationError extends ApiError {
  constructor(message: string, public errors: Record<string, string[]>, metadata?: Record<string, any>) {
    super(422, message, 'VALIDATION_ERROR', metadata)
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string, metadata?: Record<string, any>) {
    super(404, `${resource} not found`, 'NOT_FOUND', metadata)
    this.name = 'NotFoundError'
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = 'Unauthorized', metadata?: Record<string, any>) {
    super(401, message, 'UNAUTHORIZED', metadata)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'Forbidden', metadata?: Record<string, any>) {
    super(403, message, 'FORBIDDEN', metadata)
    this.name = 'ForbiddenError'
  }
}

// Error handler middleware type
export type ErrorHandlerMiddleware = (
  error: Error,
  req: any,
  res: any,
  next: any
) => void | Promise<void>

export function createErrorHandler(): ErrorHandlerMiddleware {
  return (error: Error, req: any, res: any, next: any) => {
    logger.setContext({
      requestId: req.id,
      userId: req.user?.id
    })

    if (error instanceof ApiError) {
      logger.error(error.message, error, {
        statusCode: error.statusCode,
        code: error.code
      })

      return res.status(error.statusCode).json({
        error: {
          message: error.message,
          code: error.code,
          ...(process.env.NODE_ENV === 'development' && { metadata: error.metadata })
        }
      })
    }

    // Unknown error
    logger.error('Unexpected error', error as Error, {
      path: req.path,
      method: req.method
    })

    res.status(500).json({
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
      }
    })
  }
}

// Request logging middleware type
export function createRequestLogger() {
  return (req: any, res: any, next: any) => {
    const startTime = Date.now()

    res.on('finish', () => {
      const duration = Date.now() - startTime
      logger.logRequest(req.method, req.path, res.statusCode, `${duration}ms`, req.user?.id)
    })

    next()
  }
}

// Performance monitoring
export class PerformanceMonitor {
  private marks: Map<string, number> = new Map()

  start(label: string): void {
    this.marks.set(label, performance.now())
  }

  end(label: string): number {
    const startTime = this.marks.get(label)
    if (!startTime) {
      logger.warn(`No start mark found for ${label}`)
      return 0
    }

    const duration = performance.now() - startTime
    this.marks.delete(label)

    if (duration > 1000) {
      logger.warn(`Slow operation: ${label} took ${duration.toFixed(2)}ms`)
    }

    return duration
  }

  measure<T>(label: string, fn: () => T): T {
    this.start(label)
    try {
      const result = fn()
      this.end(label)
      return result
    } catch (error) {
      logger.error(`Error in measured operation: ${label}`, error as Error)
      throw error
    }
  }

  async measureAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
    this.start(label)
    try {
      const result = await fn()
      this.end(label)
      return result
    } catch (error) {
      logger.error(`Error in measured async operation: ${label}`, error as Error)
      throw error
    }
  }
}

export const performanceMonitor = new PerformanceMonitor()
