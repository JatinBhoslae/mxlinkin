import { prisma } from '@/lib/db'
import type { PremiumTier } from '@/lib/premium-middleware'
import { INMAIL_CREDITS } from '@/lib/premium-middleware'

type InMailStatus = {
  available: number
  total: number
  used: number
  monthlyAllowance: number
  resetDate: Date
}

function nextRefillDate(from = new Date()): Date {
  const refill = new Date(from)
  refill.setMonth(refill.getMonth() + 1)
  return refill
}

function getMonthlyAllowance(tier: PremiumTier): number {
  return INMAIL_CREDITS[tier] ?? 0
}

export async function ensureInMailCredits(userId: string, tier: PremiumTier): Promise<InMailStatus> {
  const monthlyAllowance = getMonthlyAllowance(tier)
  const now = new Date()

  if (monthlyAllowance === 0) {
    return {
      available: 0,
      total: 0,
      used: 0,
      monthlyAllowance: 0,
      resetDate: nextRefillDate(now)
    }
  }

  const existing = await prisma.inMailCredits.findUnique({
    where: { userId }
  })

  if (!existing) {
    const created = await prisma.inMailCredits.create({
      data: {
        userId,
        available: monthlyAllowance,
        total: monthlyAllowance,
        used: 0,
        lastRefill: now,
        nextRefill: nextRefillDate(now)
      }
    })

    return {
      available: created.available,
      total: created.total,
      used: created.used,
      monthlyAllowance,
      resetDate: created.nextRefill
    }
  }

  if (existing.nextRefill <= now) {
    const refilled = await prisma.inMailCredits.update({
      where: { userId },
      data: {
        available: monthlyAllowance,
        total: monthlyAllowance,
        used: 0,
        lastRefill: now,
        nextRefill: nextRefillDate(now)
      }
    })

    return {
      available: refilled.available,
      total: refilled.total,
      used: refilled.used,
      monthlyAllowance,
      resetDate: refilled.nextRefill
    }
  }

  return {
    available: existing.available,
    total: existing.total,
    used: existing.used,
    monthlyAllowance,
    resetDate: existing.nextRefill
  }
}

export async function findOrCreateDirectConversation(userId: string, recipientId: string): Promise<string> {
  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId } } },
        { participants: { some: { userId: recipientId } } },
        {
          NOT: {
            participants: {
              some: {
                userId: {
                  notIn: [userId, recipientId]
                }
              }
            }
          }
        }
      ]
    },
    select: { id: true }
  })

  if (existing) return existing.id

  const created = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId },
          { userId: recipientId }
        ]
      }
    },
    select: { id: true }
  })

  return created.id
}

export async function spendInMailCredit(userId: string): Promise<void> {
  await prisma.inMailCredits.update({
    where: { userId },
    data: {
      available: { decrement: 1 },
      used: { increment: 1 }
    }
  })
}

export async function getSentInMailMessages(userId: string) {
  const logs = await prisma.inMailLog.findMany({
    where: { senderId: userId },
    orderBy: { sentAt: 'desc' },
    take: 50
  })

  const recipientIds = Array.from(new Set(logs.map((log) => log.recipientId)))
  const recipients = recipientIds.length === 0
    ? []
    : await prisma.user.findMany({
        where: { id: { in: recipientIds } },
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: { headline: true }
          }
        }
      })

  const recipientById = new Map(recipients.map((recipient) => [recipient.id, recipient]))

  return logs.map((log) => ({
    id: log.id,
    recipientId: log.recipientId,
    messageContent: log.subject ?? 'InMail message',
    createdAt: log.sentAt.toISOString(),
    status: 'sent' as const,
    recipient: {
      id: log.recipientId,
      name: recipientById.get(log.recipientId)?.name ?? 'MXLinkin Member',
      photoUrl: recipientById.get(log.recipientId)?.image ?? undefined,
      headline: recipientById.get(log.recipientId)?.profile?.headline ?? undefined
    }
  }))
}
