// QA remediation: onboarding form actions, validation and saved profile data.
import { knownSkill, TOPICS } from '@/lib/profile-catalog'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

const label = z.string().trim().min(1).max(120)
const date = z.iso.date()
const experience = z.object({
  title: label,
  company: label,
  startDate: date,
  endDate: z.union([date, z.literal('')]),
  current: z.boolean(),
}).refine(row => row.current || Boolean(row.endDate && row.endDate >= row.startDate))

const input = z.object({
  email: z.email().max(254),
  name: label,
  headline: z.string().trim().max(220).optional(),
  location: z.string().trim().max(120).optional(),
  skills: z.array(label.refine(v => Boolean(knownSkill(v)), 'Choose a recognized skill').transform(v => knownSkill(v)!)).max(50).default([]),
  experience: z.array(experience).max(25).default([]),
  education: z.array(z.object({ school: label, degree: label, field: z.string().trim().max(120), graduationYear: z.string().regex(/^\d{4}$/).refine(y => Number(y) >= 1900 && Number(y) <= new Date().getFullYear() + 15) })).max(25).default([]),
  interests: z.array(label.refine(v => TOPICS.includes(v), "Choose a recognized topic")).max(25).default([]),
})

// QA remediation (PUT): onboarding form actions, validation and saved profile data.
export async function PUT(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Sign in to save your profile.' }, { status: 401 })
  }
  const parsed = input.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Check your profile details and experience dates.' }, { status: 400 })
  }
  const { email, name, headline, location, skills, experience: entries, education, interests } = parsed.data
  if (email.toLowerCase() !== session.user.email?.toLowerCase()) {
    return NextResponse.json({ error: 'Sign in with the account you just created.' }, { status: 403 })
  }
  const userId = session.user.id
  try {
    await prisma.$transaction(async tx => {
      // Updating the same account first serializes concurrent saves for that account.
      await tx.user.update({ where: { id: userId }, data: { name } })
      const profile = await tx.profile.upsert({
        where: { userId },
        create: { userId, headline, location },
        update: { headline, location },
        select: { id: true },
      })
      const profileId = profile.id
      const [savedSkills, savedEntries] = await Promise.all([
        tx.skill.findMany({ where: { profileId }, select: { name: true } }),
        tx.experience.findMany({ where: { profileId } }),
      ])
      for (const entry of education) {
        const endDate = new Date(`${entry.graduationYear}-01-01T00:00:00Z`)
        const existing = await tx.education.findFirst({ where: { profileId, school: entry.school, degree: entry.degree, fieldOfStudy: entry.field, endDate } })
        if (!existing) await tx.education.create({ data: { profileId, school: entry.school, degree: entry.degree, fieldOfStudy: entry.field, endDate } })
      }
      for (const topic of interests) {
        const name = topic.toLowerCase().replace(/[^a-z0-9]/g, '')
        if (!name) continue
        const hashtag = await tx.hashtag.upsert({ where: { name }, create: { name, usageCount: 0 }, update: {} })
        await tx.hashtagFollow.upsert({ where: { hashtagId_userId: { hashtagId: hashtag.id, userId } }, create: { hashtagId: hashtag.id, userId }, update: {} })
      }
      const names = new Set(savedSkills.map(skill => skill.name.toLowerCase()))
      for (const name of skills) {
        const key = name.toLowerCase()
        if (names.has(key)) continue
        await tx.skill.create({ data: { profileId, name } })
        names.add(key)
      }
      for (const entry of entries) {
        const startDate = new Date(entry.startDate)
        const endDate = !entry.current && entry.endDate ? new Date(entry.endDate) : null
        const exists = savedEntries.some(row => row.title === entry.title && row.company === entry.company &&
          row.startDate.getTime() === startDate.getTime() && row.endDate?.getTime() === endDate?.getTime() &&
          row.isCurrent === entry.current)
        if (exists) continue
        savedEntries.push(await tx.experience.create({
          data: { profileId, title: entry.title, company: entry.company, startDate, endDate, isCurrent: entry.current },
        }))
      }
    })
    return NextResponse.json({ saved: true })
  } catch {
    return NextResponse.json({ error: 'Profile could not be saved. Please try again.' }, { status: 500 })
  }
}
