import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting live streaming demo data seeding...\n')

  // Create demo users
  console.log('👥 Creating demo users...')
  
  const broadcaster = await prisma.user.upsert({
    where: { email: 'broadcaster@example.com' },
    update: {},
    create: {
      email: 'broadcaster@example.com',
      name: 'Sarah Johnson',
      passwordHash: await hash('password123', 10),
      image: 'https://i.pravatar.cc/150?img=1',
    },
  })

  const instructor = await prisma.user.upsert({
    where: { email: 'instructor@example.com' },
    update: {},
    create: {
      email: 'instructor@example.com',
      name: 'Dr. Michael Chen',
      passwordHash: await hash('password123', 10),
      image: 'https://i.pravatar.cc/150?img=12',
    },
  })

  // Create viewer accounts
  const viewers = await Promise.all([
    prisma.user.upsert({
      where: { email: 'viewer1@example.com' },
      update: {},
      create: {
        email: 'viewer1@example.com',
        name: 'Emily Rodriguez',
        passwordHash: await hash('password123', 10),
        image: 'https://i.pravatar.cc/150?img=5',
      },
    }),
    prisma.user.upsert({
      where: { email: 'viewer2@example.com' },
      update: {},
      create: {
        email: 'viewer2@example.com',
        name: 'James Park',
        passwordHash: await hash('password123', 10),
        image: 'https://i.pravatar.cc/150?img=14',
      },
    }),
    prisma.user.upsert({
      where: { email: 'viewer3@example.com' },
      update: {},
      create: {
        email: 'viewer3@example.com',
        name: 'Olivia Martinez',
        passwordHash: await hash('password123', 10),
        image: 'https://i.pravatar.cc/150?img=9',
      },
    }),
    prisma.user.upsert({
      where: { email: 'viewer4@example.com' },
      update: {},
      create: {
        email: 'viewer4@example.com',
        name: 'Alex Kumar',
        passwordHash: await hash('password123', 10),
        image: 'https://i.pravatar.cc/150?img=33',
      },
    }),
    prisma.user.upsert({
      where: { email: 'viewer5@example.com' },
      update: {},
      create: {
        email: 'viewer5@example.com',
        name: 'Sophie Williams',
        passwordHash: await hash('password123', 10),
        image: 'https://i.pravatar.cc/150?img=44',
      },
    }),
  ])

  console.log(`✅ Created ${viewers.length + 2} demo users\n`)

  // Create demo events
  console.log('📅 Creating demo events...')

  const event1 = await prisma.event.create({
    data: {
      title: 'Next.js 15 Launch Event',
      description: 'Join us for the official launch of Next.js 15 with live demos, Q&A, and exclusive insights from the core team.',
      startTime: new Date('2026-02-15T18:00:00Z'),
      endTime: new Date('2026-02-15T20:00:00Z'),
      location: 'Virtual Event',
      eventType: 'virtual',
      virtualLink: 'https://meet.example.com/nextjs-launch',
      maxAttendees: 500,
      organizerId: broadcaster.id,
      coverImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
      isPublic: true,
    },
  })

  const event2 = await prisma.event.create({
    data: {
      title: 'React Performance Optimization Workshop',
      description: 'Deep dive into React performance patterns, profiling, and optimization techniques.',
      startTime: new Date('2026-02-20T16:00:00Z'),
      endTime: new Date('2026-02-20T18:00:00Z'),
      location: 'Virtual Workshop',
      eventType: 'virtual',
      virtualLink: 'https://meet.example.com/react-perf',
      maxAttendees: 200,
      organizerId: broadcaster.id,
      coverImage: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800',
      isPublic: true,
    },
  })

  console.log(`✅ Created 2 demo events\n`)

  // Create demo courses
  console.log('📚 Creating demo courses...')

  const course1 = await prisma.course.create({
    data: {
      title: 'Modern Full Stack Development',
      description: 'Master full stack development with Next.js, TypeScript, Prisma, and PostgreSQL.',
      instructorId: instructor.id,
      category: 'Web Development',
      level: 'INTERMEDIATE',
      duration: 3600, // 60 hours in minutes
      thumbnailUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800',
      rating: 4.7,
      enrolled: 156,
    },
  })

  const course2 = await prisma.course.create({
    data: {
      title: 'Advanced TypeScript Patterns',
      description: 'Learn advanced TypeScript techniques, generics, type guards, and conditional types.',
      instructorId: instructor.id,
      category: 'Programming',
      level: 'ADVANCED',
      duration: 2400, // 40 hours in minutes
      thumbnailUrl: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800',
      rating: 4.9,
      enrolled: 89,
    },
  })

  console.log(`✅ Created 2 demo courses\n`)

  // Create live stream sessions with analytics
  console.log('📡 Creating live stream sessions with analytics...')

  // Event 1 Stream (completed)
  const event1Stream = await prisma.liveStream.create({
    data: {
      streamType: 'EVENT',
      resourceId: event1.id,
      broadcasterId: broadcaster.id,
      isActive: false,
      viewerCount: 0,
      startedAt: new Date('2026-02-08T18:00:00Z'),
      endedAt: new Date('2026-02-08T19:45:00Z'),
    },
  })

  // Event 1 Analytics
  const event1Analytics = await prisma.streamAnalytics.create({
    data: {
      streamId: event1Stream.id,
      streamType: 'event',
      totalViewers: 87,
      peakViewers: 64,
      totalChatMessages: 234,
      totalReactions: 156,
      averageWatchTime: 3240, // 54 minutes
      totalWatchTime: 281880, // Total of all watch times
    },
  })

  // Event 1 Viewer Sessions
  const event1Sessions = await Promise.all([
    prisma.viewerSession.create({
      data: {
        streamId: event1Stream.id,
        userId: viewers[0].id,
        joinedAt: new Date('2026-02-08T18:02:00Z'),
        leftAt: new Date('2026-02-08T19:38:00Z'),
        watchTime: 5760, // 96 minutes (highly engaged)
        chatMessages: 12,
        reactions: 8,
        isActive: false,
      },
    }),
    prisma.viewerSession.create({
      data: {
        streamId: event1Stream.id,
        userId: viewers[1].id,
        joinedAt: new Date('2026-02-08T18:05:00Z'),
        leftAt: new Date('2026-02-08T19:42:00Z'),
        watchTime: 5820, // 97 minutes
        chatMessages: 18,
        reactions: 15,
        isActive: false,
      },
    }),
    prisma.viewerSession.create({
      data: {
        streamId: event1Stream.id,
        userId: viewers[2].id,
        joinedAt: new Date('2026-02-08T18:15:00Z'),
        leftAt: new Date('2026-02-08T18:45:00Z'),
        watchTime: 1800, // 30 minutes (moderate)
        chatMessages: 3,
        reactions: 2,
        isActive: false,
      },
    }),
    prisma.viewerSession.create({
      data: {
        streamId: event1Stream.id,
        userId: viewers[3].id,
        joinedAt: new Date('2026-02-08T18:10:00Z'),
        leftAt: new Date('2026-02-08T19:40:00Z'),
        watchTime: 5400, // 90 minutes
        chatMessages: 7,
        reactions: 5,
        isActive: false,
      },
    }),
    prisma.viewerSession.create({
      data: {
        streamId: event1Stream.id,
        userId: viewers[4].id,
        joinedAt: new Date('2026-02-08T18:30:00Z'),
        leftAt: new Date('2026-02-08T18:50:00Z'),
        watchTime: 1200, // 20 minutes (low engagement)
        chatMessages: 1,
        reactions: 0,
        isActive: false,
      },
    }),
  ])

  // Course 1 Stream (active - currently live)
  const course1Stream = await prisma.liveStream.create({
    data: {
      streamType: 'COURSE',
      resourceId: course1.id,
      broadcasterId: instructor.id,
      isActive: true,
      viewerCount: 23,
      startedAt: new Date('2026-02-10T14:00:00Z'),
      endedAt: null,
    },
  })

  // Course 1 Analytics (live, ongoing)
  const course1Analytics = await prisma.streamAnalytics.create({
    data: {
      streamId: course1Stream.id,
      streamType: 'course',
      totalViewers: 23,
      peakViewers: 25,
      totalChatMessages: 45,
      totalReactions: 32,
      averageWatchTime: 1800, // 30 minutes so far
      totalWatchTime: 41400,
    },
  })

  // Course 1 Active Viewer Sessions
  const course1Sessions = await Promise.all([
    prisma.viewerSession.create({
      data: {
        streamId: course1Stream.id,
        userId: viewers[0].id,
        joinedAt: new Date('2026-02-10T14:01:00Z'),
        leftAt: null,
        watchTime: 2340, // 39 minutes (currently watching)
        chatMessages: 8,
        reactions: 5,
        isActive: true,
      },
    }),
    prisma.viewerSession.create({
      data: {
        streamId: course1Stream.id,
        userId: viewers[1].id,
        joinedAt: new Date('2026-02-10T14:05:00Z'),
        leftAt: null,
        watchTime: 2100, // 35 minutes
        chatMessages: 12,
        reactions: 7,
        isActive: true,
      },
    }),
    prisma.viewerSession.create({
      data: {
        streamId: course1Stream.id,
        userId: viewers[3].id,
        joinedAt: new Date('2026-02-10T14:20:00Z'),
        leftAt: null,
        watchTime: 1200, // 20 minutes
        chatMessages: 2,
        reactions: 1,
        isActive: true,
      },
    }),
  ])

  console.log(`✅ Created live stream sessions with analytics\n`)

  // Create recordings
  console.log('🎥 Creating stream recordings...')

  const recording1 = await prisma.recording.create({
    data: {
      streamId: event1Stream.id,
      streamType: 'event',
      title: 'Next.js 15 Launch Event - Full Recording',
      url: 'https://cdn.example.com/recordings/nextjs-15-launch.webm',
      duration: 6300, // 1h 45m
      fileSize: 1024 * 1024 * 450, // 450 MB
      mimeType: 'video/webm',
      uploadedBy: broadcaster.id,
      createdAt: new Date('2026-02-08T20:00:00Z'),
    },
  })

  // Create event2 stream for recording
  const event2Stream = await prisma.liveStream.create({
    data: {
      streamType: 'EVENT',
      resourceId: event2.id,
      broadcasterId: broadcaster.id,
      isActive: false,
      viewerCount: 0,
      startedAt: new Date('2026-02-06T16:00:00Z'),
      endedAt: new Date('2026-02-06T18:00:00Z'),
    },
  })

  const recording2 = await prisma.recording.create({
    data: {
      streamId: event2Stream.id,
      streamType: 'event',
      title: 'React Performance Workshop - Session 1',
      url: 'https://cdn.example.com/recordings/react-perf-workshop.webm',
      duration: 7200, // 2h
      fileSize: 1024 * 1024 * 520, // 520 MB
      mimeType: 'video/webm',
      uploadedBy: broadcaster.id,
      createdAt: new Date('2026-02-06T18:30:00Z'),
    },
  })

  // Create course2 stream for recording
  const course2Stream = await prisma.liveStream.create({
    data: {
      streamType: 'COURSE',
      resourceId: course2.id,
      broadcasterId: instructor.id,
      isActive: false,
      viewerCount: 0,
      startedAt: new Date('2026-02-05T14:00:00Z'),
      endedAt: new Date('2026-02-05T15:30:00Z'),
    },
  })

  const recording3 = await prisma.recording.create({
    data: {
      streamId: course2Stream.id,
      streamType: 'course',
      title: 'TypeScript Generics Deep Dive',
      url: 'https://cdn.example.com/recordings/typescript-generics.webm',
      duration: 5400, // 1h 30m
      fileSize: 1024 * 1024 * 380, // 380 MB
      mimeType: 'video/webm',
      uploadedBy: instructor.id,
      createdAt: new Date('2026-02-05T16:00:00Z'),
    },
  })

  console.log(`✅ Created 3 demo recordings\n`)

  // Summary
  console.log('📊 Seeding Summary:')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`👥 Users Created: ${viewers.length + 2}`)
  console.log(`   - Broadcasters: 1 (${broadcaster.name})`)
  console.log(`   - Instructors: 1 (${instructor.name})`)
  console.log(`   - Viewers: ${viewers.length}`)
  console.log()
  console.log(`📅 Events Created: 2`)
  console.log(`   - ${event1.title}`)
  console.log(`   - ${event2.title}`)
  console.log()
  console.log(`📚 Courses Created: 2`)
  console.log(`   - ${course1.title}`)
  console.log(`   - ${course2.title}`)
  console.log()
  console.log(`📡 Live Streams: 4`)
  console.log(`   - Event 1 Stream (completed): ${event1Stream.id}`)
  console.log(`   - Event 2 Stream (completed): ${event2Stream.id}`)
  console.log(`   - Course 1 Stream (LIVE NOW): ${course1Stream.id}`)
  console.log(`   - Course 2 Stream (completed): ${course2Stream.id}`)
  console.log()
  console.log(`📊 Analytics:`)
  console.log(`   - Total viewer sessions tracked: ${event1Sessions.length + course1Sessions.length}`)
  console.log(`   - Peak concurrent viewers: ${event1Analytics.peakViewers}`)
  console.log(`   - Total chat messages: ${event1Analytics.totalChatMessages + course1Analytics.totalChatMessages}`)
  console.log(`   - Total reactions: ${event1Analytics.totalReactions + course1Analytics.totalReactions}`)
  console.log()
  console.log(`🎥 Recordings: 3`)
  console.log(`   - Event recordings: 2`)
  console.log(`   - Course recordings: 1`)
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log()
  console.log('✅ Live streaming demo data seeding complete!')
  console.log()
  console.log('🔐 Demo Login Credentials:')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('Broadcaster:')
  console.log('  Email: broadcaster@example.com')
  console.log('  Password: password123')
  console.log()
  console.log('Instructor:')
  console.log('  Email: instructor@example.com')
  console.log('  Password: password123')
  console.log()
  console.log('Viewers (1-5):')
  console.log('  Email: viewer1@example.com to viewer5@example.com')
  console.log('  Password: password123')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('❌ Seeding failed:', e)
    await prisma.$disconnect()
    process.exit(1)
  })
