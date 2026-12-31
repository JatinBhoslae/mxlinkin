import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads')
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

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
    if (!file.type.startsWith('image/')) {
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
    const timestamp = Date.now()
    const ext = file.name.split('.').pop()
    const filename = `${session.user.id}-${timestamp}.${ext}`
    const filepath = join(UPLOAD_DIR, filename)

    // Convert file to buffer and write
    const buffer = Buffer.from(await file.arrayBuffer())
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
