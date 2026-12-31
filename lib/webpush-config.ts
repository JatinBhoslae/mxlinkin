// Web Push Configuration
import webpush from 'web-push'
import { createECDH } from 'crypto'

// Initialize VAPID details on module load
function initializeWebPush() {
  try {
    const privateKey = process.env.VAPID_PRIVATE_KEY
    const ecdh = createECDH('prime256v1')
    if (privateKey) ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'))
    const publicKey = privateKey ? ecdh.getPublicKey().toString('base64url') : undefined

    if (!publicKey || !privateKey) {
      console.warn('[WebPush] VAPID keys not configured. Push notifications will be disabled.')
      console.warn('[WebPush] Generate keys with: npx web-push generate-vapid-keys')
      return
    }

    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:notifications@mxlinkin.local',
      publicKey,
      privateKey
    )
    console.log('[WebPush] VAPID keys configured successfully')
  } catch (error) {
    console.error('[WebPush] Failed to initialize:', error)
  }
}

// Only initialize on server side
if (typeof window === 'undefined') {
  initializeWebPush()
}

export default webpush
