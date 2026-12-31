/**
 * Data Import/Export Tools
 * - Export user data (GDPR compliance)
 * - Import connections from CSV
 * - Import profile data
 * - Bulk operations for admins
 */

import { prisma } from './db'
import { Parser } from 'json2csv'
import { parseCSV } from './import-parser'

export interface ContactImportInput {
  email?: string
  name?: string
  company?: string
  position?: string
}

export async function importConnectionsFromContacts(
  userId: string,
  contacts: ContactImportInput[]
): Promise<{
  imported: number
  failed: Array<{ email: string; reason: string }>
  total: number
}> {
  const uniqueByEmail = new Map<string, ContactImportInput>()

  for (const contact of contacts) {
    const normalizedEmail = contact.email?.trim().toLowerCase()
    if (!normalizedEmail) continue
    if (!uniqueByEmail.has(normalizedEmail)) {
      uniqueByEmail.set(normalizedEmail, { ...contact, email: normalizedEmail })
    }
  }

  let imported = 0
  const failed: Array<{ email: string; reason: string }> = []

  for (const [email] of uniqueByEmail) {
    try {
      const targetUser = await prisma.user.findUnique({ where: { email } })

      if (!targetUser) {
        failed.push({ email, reason: 'User not found' })
        continue
      }

      if (targetUser.id === userId) {
        failed.push({ email, reason: 'Cannot connect to yourself' })
        continue
      }

      const existingConnection = await prisma.connection.findFirst({
        where: {
          OR: [
            { fromUserId: userId, toUserId: targetUser.id },
            { fromUserId: targetUser.id, toUserId: userId }
          ]
        }
      })

      if (existingConnection) {
        failed.push({ email, reason: 'Connection already exists' })
        continue
      }

      await prisma.connection.create({
        data: {
          fromUserId: userId,
          toUserId: targetUser.id,
          status: 'PENDING',
          note: null
        }
      })

      imported++
    } catch (error) {
      failed.push({
        email,
        reason: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  }

  return {
    imported,
    failed,
    total: uniqueByEmail.size
  }
}

/**
 * Export all user data (GDPR compliance)
 */
export async function exportUserData(userId: string): Promise<{
  user: any
  profile: any
  posts: any[]
  comments: any[]
  connections: any[]
  messages: any[]
  savedJobs: any[]
  jobApplications: any[]
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        include: {
          experiences: true,
          educations: true,
          skills: true
        }
      }
    }
  })

  if (!user) {
    throw new Error('User not found')
  }

  const [posts, comments, connections, messages, savedJobs, jobApplications] = await Promise.all([
    prisma.post.findMany({
      where: { authorId: userId },
      include: {
        reactions: true,
        comments: true,
        shares: true
      }
    }),
    prisma.comment.findMany({
      where: { authorId: userId }
    }),
    prisma.connection.findMany({
      where: {
        OR: [
          { fromUserId: userId },
          { toUserId: userId }
        ]
      },
      include: {
        fromUser: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        toUser: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    }),
    prisma.message.findMany({
      where: {
        OR: [
          { authorId: userId },
          { senderId: userId }
        ]
      }
    }),
    prisma.savedJob.findMany({
      where: { userId },
      include: {
        job: true
      }
    }),
    prisma.jobApplication.findMany({
      where: { userId },
      include: {
        job: true
      }
    })
  ])

  // Remove sensitive data
  const { passwordHash, twoFactorSecret, twoFactorBackupCodes, ...sanitizedUser } = user

  return {
    user: sanitizedUser,
    profile: user.profile,
    posts,
    comments,
    connections,
    messages,
    savedJobs,
    jobApplications
  }
}

/**
 * Export user data as JSON
 */
export async function exportUserDataAsJSON(userId: string): Promise<string> {
  const data = await exportUserData(userId)
  return JSON.stringify(data, null, 2)
}

/**
 * Export user data as CSV (simplified version)
 */
export async function exportUserDataAsCSV(userId: string): Promise<string> {
  const data = await exportUserData(userId)

  // Create CSV for each data type
  const csvSections: string[] = []

  // Posts CSV
  if (data.posts.length > 0) {
    const postsData = data.posts.map(post => ({
      id: post.id,
      content: post.content,
      visibility: post.visibility,
      createdAt: post.createdAt,
      reactions: post.reactions.length,
      comments: post.comments.length,
      shares: post.shares.length
    }))
    const postsParser = new Parser()
    csvSections.push('=== POSTS ===\n' + postsParser.parse(postsData))
  }

  // Connections CSV
  if (data.connections.length > 0) {
    const connectionsData = data.connections.map(conn => ({
      name: conn.fromUserId === userId ? conn.toUser.name : conn.fromUser.name,
      email: conn.fromUserId === userId ? conn.toUser.email : conn.fromUser.email,
      status: conn.status,
      connectedAt: conn.acceptedAt || conn.createdAt
    }))
    const connectionsParser = new Parser()
    csvSections.push('\n\n=== CONNECTIONS ===\n' + connectionsParser.parse(connectionsData))
  }

  return csvSections.join('\n\n')
}

/**
 * Import connections from CSV
 * Expected format: email,name,note
 */
export async function importConnectionsFromCSV(
  userId: string,
  csvContent: string
): Promise<{
  imported: number
  failed: Array<{ email: string; reason: string }>
}> {
  const parsedContacts = parseCSV(csvContent)
  const hasAnyEmail = parsedContacts.some((contact) => Boolean(contact.email?.trim()))

  if (!hasAnyEmail) {
    throw new Error('CSV must contain an "email" column')
  }

  const result = await importConnectionsFromContacts(userId, parsedContacts)
  return { imported: result.imported, failed: result.failed }
}

/**
 * Import profile data from JSON
 */
export async function importProfileData(
  userId: string,
  data: {
    headline?: string
    bio?: string
    location?: string
    experiences?: Array<{
      title: string
      company: string
      location?: string
      description?: string
      startDate: Date
      endDate?: Date
      isCurrent: boolean
    }>
    educations?: Array<{
      school: string
      degree?: string
      fieldOfStudy?: string
      startDate?: Date
      endDate?: Date
    }>
    skills?: Array<{ name: string }>
  }
): Promise<boolean> {
  try {
    // Get or create profile
    let profile = await prisma.profile.findUnique({
      where: { userId }
    })

    if (!profile) {
      profile = await prisma.profile.create({
        data: {
          userId,
          headline: data.headline,
          bio: data.bio,
          location: data.location
        }
      })
    } else {
      // Update profile
      await prisma.profile.update({
        where: { userId },
        data: {
          headline: data.headline || profile.headline,
          bio: data.bio || profile.bio,
          location: data.location || profile.location
        }
      })
    }

    // Import experiences
    if (data.experiences && data.experiences.length > 0) {
      await Promise.all(
        data.experiences.map(exp =>
          prisma.experience.create({
            data: {
              profileId: profile.id,
              title: exp.title,
              company: exp.company,
              location: exp.location,
              description: exp.description,
              startDate: new Date(exp.startDate),
              endDate: exp.endDate ? new Date(exp.endDate) : null,
              isCurrent: exp.isCurrent
            }
          })
        )
      )
    }

    // Import educations
    if (data.educations && data.educations.length > 0) {
      await Promise.all(
        data.educations.map(edu =>
          prisma.education.create({
            data: {
              profileId: profile.id,
              school: edu.school,
              degree: edu.degree,
              fieldOfStudy: edu.fieldOfStudy,
              startDate: edu.startDate ? new Date(edu.startDate) : null,
              endDate: edu.endDate ? new Date(edu.endDate) : null
            }
          })
        )
      )
    }

    // Import skills
    if (data.skills && data.skills.length > 0) {
      // Check for existing skills to avoid duplicates
      const existingSkills = await prisma.skill.findMany({
        where: {
          profileId: profile.id,
          name: { in: data.skills.map(s => s.name) }
        }
      })

      const existingSkillNames = new Set(existingSkills.map(s => s.name))

      const newSkills = data.skills.filter(s => !existingSkillNames.has(s.name))

      if (newSkills.length > 0) {
        await Promise.all(
          newSkills.map(skill =>
            prisma.skill.create({
              data: {
                profileId: profile.id,
                name: skill.name
              }
            })
          )
        )
      }
    }

    return true
  } catch (error) {
    console.error('Import profile data error:', error)
    return false
  }
}

/**
 * Delete all user data (Right to be forgotten - GDPR)
 */
export async function deleteAllUserData(userId: string): Promise<boolean> {
  try {
    // This will cascade delete related data based on onDelete: Cascade in schema
    await prisma.user.delete({
      where: { id: userId }
    })
    return true
  } catch (error) {
    console.error('Delete user data error:', error)
    return false
  }
}

/**
 * Anonymize user data (alternative to deletion)
 */
export async function anonymizeUserData(userId: string): Promise<boolean> {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        name: 'Deleted User',
        email: `deleted_${userId}@deleted.com`,
        image: null,
        phoneNumber: null,
        passwordHash: null,
        twoFactorSecret: null,
        twoFactorBackupCodes: []
      }
    })

    // Anonymize profile if exists
    const profile = await prisma.profile.findUnique({
      where: { userId }
    })

    if (profile) {
      await prisma.profile.update({
        where: { userId },
        data: {
          headline: null,
          bio: null,
          about: null,
          location: null,
          customUrl: null,
          photoUrl: null
        }
      })
    }

    return true
  } catch (error) {
    console.error('Anonymize user data error:', error)
    return false
  }
}
