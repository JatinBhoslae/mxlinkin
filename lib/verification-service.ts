import { prisma } from '@/lib/prisma'
import { awardBadgeToUser } from '@/lib/badge-service'

export const PROFILE_VERIFICATION_CONTENT_TYPE = 'profile_verification'
export const PROFILE_VERIFICATION_BADGE_NAME = 'Profile Verified'

export async function getLatestVerificationRequest(userId: string) {
  return prisma.report.findFirst({
    where: {
      reporterId: userId,
      contentType: PROFILE_VERIFICATION_CONTENT_TYPE,
      contentId: userId,
      reason: 'OTHER'
    },
    orderBy: { createdAt: 'desc' }
  })
}

export async function hasProfileVerificationBadge(userId: string): Promise<boolean> {
  const badge = await prisma.badge.findUnique({
    where: { name: PROFILE_VERIFICATION_BADGE_NAME },
    select: { id: true }
  })

  if (!badge) {
    return false
  }

  const userBadge = await prisma.userBadge.findUnique({
    where: {
      userId_badgeId: {
        userId,
        badgeId: badge.id
      }
    },
    select: { id: true }
  })

  return Boolean(userBadge)
}

export async function submitVerificationRequest(userId: string, description?: string) {
  const existing = await prisma.report.findFirst({
    where: {
      reporterId: userId,
      contentType: PROFILE_VERIFICATION_CONTENT_TYPE,
      contentId: userId,
      reason: 'OTHER',
      status: {
        in: ['PENDING', 'REVIEWING']
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  if (existing) {
    return existing
  }

  return prisma.report.create({
    data: {
      reporterId: userId,
      reportedUserId: userId,
      contentType: PROFILE_VERIFICATION_CONTENT_TYPE,
      contentId: userId,
      reason: 'OTHER',
      description: description || 'Profile verification request',
      status: 'PENDING'
    }
  })
}

export async function approveVerificationRequest(requestId: string, adminUserId: string) {
  const request = await prisma.report.findUnique({
    where: { id: requestId }
  })

  if (!request || request.contentType !== PROFILE_VERIFICATION_CONTENT_TYPE) {
    return null
  }

  const updated = await prisma.report.update({
    where: { id: requestId },
    data: {
      status: 'RESOLVED',
      resolvedById: adminUserId,
      resolvedAt: new Date()
    }
  })

  await awardBadgeToUser(
    request.reporterId,
    PROFILE_VERIFICATION_BADGE_NAME,
    adminUserId,
    'Profile verification approved'
  )

  return updated
}

export async function rejectVerificationRequest(requestId: string, adminUserId: string, note?: string) {
  const request = await prisma.report.findUnique({
    where: { id: requestId }
  })

  if (!request || request.contentType !== PROFILE_VERIFICATION_CONTENT_TYPE) {
    return null
  }

  return prisma.report.update({
    where: { id: requestId },
    data: {
      status: 'DISMISSED',
      resolvedById: adminUserId,
      resolvedAt: new Date(),
      description: note ? `${request.description || ''}\nRejection note: ${note}`.trim() : request.description
    }
  })
}
