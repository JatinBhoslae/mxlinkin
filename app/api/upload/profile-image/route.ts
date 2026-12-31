// QA remediation: authenticated upload and allowed file checks.
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { randomUUID } from 'crypto'

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads')
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

// QA remediation (POST): authenticated upload and allowed file checks.
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size must be less than 5MB' },
        { status: 400 }
      )
    }

    // Create uploads directory if it doesn't exist
    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true })
    }

    // Generate unique filename
    const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' } as Record<string, string>)[file.type]
    const filename = `${randomUUID()}.${ext}`
    const filepath = join(UPLOAD_DIR, filename)

    // Convert file to buffer and write
    const buffer = Buffer.from(await file.arrayBuffer())
    const valid = file.type === 'image/jpeg' ? buffer.subarray(0, 3).equals(Buffer.from([255,216,255])) : file.type === 'image/png' ? buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : file.type === 'image/gif' ? ['GIF87a','GIF89a'].includes(buffer.subarray(0,6).toString()) : buffer.subarray(0,4).toString() === 'RIFF' && buffer.subarray(8,12).toString() === 'WEBP'
    if (!valid) return NextResponse.json({ error: 'Invalid image file' }, { status: 400 })
    await writeFile(filepath, buffer)

    const imageUrl = `/uploads/${filename}`

    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.user.id },
        data: { image: imageUrl },
      }),
      prisma.profile.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          photoUrl: imageUrl,
        },
        update: { photoUrl: imageUrl },
      }),
    ])

    return NextResponse.json({
      success: true,
      imageUrl,
      filename,
      imageSync: { userId: session.user.id, photoUrl: imageUrl, bannerUrl: undefined },
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500 }
      )
  }
}
