import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'fs/promises'
import { join, extname } from 'path'

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads', 'images')
const MAX_FILE_SIZE = 10 * 1024 * 1024

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'File must be an image' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File size must be less than 10MB' }, { status: 400 })
    }

    await mkdir(UPLOAD_DIR, { recursive: true })

    const extension = extname(file.name).toLowerCase() || '.jpg'
    const filename = `${session.user.id}-${Date.now()}${extension}`
    const filepath = join(UPLOAD_DIR, filename)
    await writeFile(filepath, Buffer.from(await file.arrayBuffer()))

    const imageUrl = `/uploads/images/${filename}`

    await prisma.profile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        bannerKey: imageUrl,
      },
      update: {
        bannerKey: imageUrl,
      },
    })

    return NextResponse.json({
      success: true,
      imageUrl,
      filename,
      imageSync: { userId: session.user.id, bannerUrl: imageUrl },
    })
  } catch (error) {
    console.error('Cover image upload error:', error)
    return NextResponse.json({ error: 'Failed to upload cover image' }, { status: 500 })
  }
}
