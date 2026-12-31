// This file configures the initialization of Sentry on the server.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs"

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN

if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,

    // Adjust this value in production, or use tracesSampler for greater control
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

    // Setting this option to true will print useful information to the console while you're setting up Sentry.
    debug: false,

    environment: process.env.NODE_ENV || 'development',

    // You can remove this option if you're not planning to use the Sentry Session Replay feature:
    replaysSessionSampleRate: 0.1,

    // If the entire session is not sampled, use the below sample rate to sample
    // sessions when an error occurs.
    replaysOnErrorSampleRate: 1.0,

    // Note: if you want to override the automatic release value, do not set a
    // `release` value here - use the environment variable `SENTRY_RELEASE`, so
    // that it will also get attached to your source maps

    beforeSend(event, hint) {
      // Filter out certain errors
      if (event.exception) {
        const error = hint.originalException
        
        // Don't send client-side network errors
        if (error && typeof error === 'object' && 'message' in error) {
          const message = String(error.message)
          if (message.includes('Network request failed') || 
              message.includes('Failed to fetch')) {
            return null
          }
        }
      }

      return event
    },

    integrations: [
      // Add additional integrations as needed
    ],

    // Custom tags
    initialScope: {
      tags: {
        app: 'linkedin-clone',
      },
    },
  })
} else {
  console.warn('⚠️ Sentry DSN not configured. Error tracking disabled.')
}
