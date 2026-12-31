import { prisma } from './db'

export async function recordDevice(userId: string, req: Request) {
  const userAgent = req.headers.get('user-agent') || 'Unknown'
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'Unknown'

  const deviceInfo = parseUserAgent(userAgent)

  await prisma.$executeRaw`
    INSERT INTO "UserDevice" ("userId", "deviceType", "browser", "os", "ipAddress", "lastActiveAt")
    VALUES (${userId}::uuid, ${deviceInfo.deviceType}, ${deviceInfo.browser}, ${deviceInfo.os}, ${ip}, NOW())
    ON CONFLICT ("userId", "deviceType", "browser", "os")
    DO UPDATE SET "lastActiveAt" = NOW(), "ipAddress" = EXCLUDED."ipAddress"
  `
}

function parseUserAgent(ua: string) {
  const deviceType = /mobile/i.test(ua) ? 'mobile' : /tablet/i.test(ua) ? 'tablet' : 'desktop'
  
  let browser = 'Unknown'
  if (/chrome/i.test(ua)) browser = 'Chrome'
  else if (/firefox/i.test(ua)) browser = 'Firefox'
  else if (/safari/i.test(ua)) browser = 'Safari'
  else if (/edge/i.test(ua)) browser = 'Edge'

  let os = 'Unknown'
  if (/windows/i.test(ua)) os = 'Windows'
  else if (/mac/i.test(ua)) os = 'macOS'
  else if (/linux/i.test(ua)) os = 'Linux'
  else if (/android/i.test(ua)) os = 'Android'
  else if (/ios/i.test(ua)) os = 'iOS'

  return { deviceType, browser, os }
}
