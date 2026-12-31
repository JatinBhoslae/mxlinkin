#!/usr/bin/env node

/**
 * Background worker for processing async tasks
 * Run with: node scripts/worker.js
 */

const { processDeliveryQueue } = require('../lib/notifications')
const { processScheduledDeletions, applyDataRetention } = require('../lib/compliance')

const POLL_INTERVAL = 60000 // 1 minute

async function runWorker() {
  console.log('Worker started at', new Date().toISOString())

  setInterval(async () => {
    try {
      console.log('Processing notification queue...')
      await processDeliveryQueue()
    } catch (error) {
      console.error('Notification processing error:', error)
    }
  }, POLL_INTERVAL)

  // Run compliance tasks every hour
  setInterval(async () => {
    try {
      console.log('Running compliance tasks...')
      await processScheduledDeletions()
      await applyDataRetention()
    } catch (error) {
      console.error('Compliance task error:', error)
    }
  }, 3600000) // 1 hour
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('Worker shutting down...')
  process.exit(0)
})

process.on('SIGINT', () => {
  console.log('Worker shutting down...')
  process.exit(0)
})

runWorker().catch(console.error)
