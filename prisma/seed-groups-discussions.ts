import { prisma } from '../lib/db'
import bcrypt from 'bcryptjs'

interface SeedUser {
  name: string
  email: string
}

interface GroupSeed {
  name: string
  category: string
  visibility: 'PUBLIC' | 'PRIVATE'
  description: string
  ownerEmail: string
  memberEmails: string[]
  posts: Array<{
    authorEmail: string
    content: string
    comments: Array<{
      authorEmail: string
      content: string
      replies: Array<{
        authorEmail: string
        content: string
      }>
    }>
  }>
}

const seedUsers: SeedUser[] = [
  { name: 'Ava Patel', email: 'ava.patel@groups-demo.com' },
  { name: 'Liam Chen', email: 'liam.chen@groups-demo.com' },
  { name: 'Noah Garcia', email: 'noah.garcia@groups-demo.com' },
  { name: 'Mia Rodriguez', email: 'mia.rodriguez@groups-demo.com' },
  { name: 'Ethan Lee', email: 'ethan.lee@groups-demo.com' },
  { name: 'Sophia Turner', email: 'sophia.turner@groups-demo.com' },
  { name: 'Arjun Mehta', email: 'arjun.mehta@groups-demo.com' },
  { name: 'Zoe Williams', email: 'zoe.williams@groups-demo.com' },
  { name: 'Lucas Brown', email: 'lucas.brown@groups-demo.com' },
  { name: 'Grace Kim', email: 'grace.kim@groups-demo.com' },
]

const groupSeeds: GroupSeed[] = [
  {
    name: 'AI Builders Guild',
    category: 'AI & Machine Learning',
    visibility: 'PUBLIC',
    description:
      'Category: AI & Machine Learning. Builders sharing LLM architecture patterns, inference optimization, eval pipelines, and production lessons.',
    ownerEmail: 'ava.patel@groups-demo.com',
    memberEmails: [
      'liam.chen@groups-demo.com',
      'noah.garcia@groups-demo.com',
      'mia.rodriguez@groups-demo.com',
      'ethan.lee@groups-demo.com',
      'arjun.mehta@groups-demo.com',
    ],
    posts: [
      {
        authorEmail: 'ava.patel@groups-demo.com',
        content:
          'Discussion: What evaluation stack are you using for retrieval quality in production? We are comparing hit-rate@k + groundedness checks with human spot reviews. #ai #llm #evaluation',
        comments: [
          {
            authorEmail: 'liam.chen@groups-demo.com',
            content:
              'We use an offline benchmark plus weekly canary prompts in production. Biggest win came from domain-specific hard negatives.',
            replies: [
              {
                authorEmail: 'arjun.mehta@groups-demo.com',
                content:
                  'Same here. Hard negatives changed ranking quality dramatically for us too.',
              },
            ],
          },
          {
            authorEmail: 'noah.garcia@groups-demo.com',
            content:
              'Add latency budget tracking to your eval dashboard. Great answers with 3x latency still hurt UX.',
            replies: [
              {
                authorEmail: 'ava.patel@groups-demo.com',
                content:
                  'Great point. We are now gating releases on p95 latency and quality together.',
              },
            ],
          },
        ],
      },
      {
        authorEmail: 'ethan.lee@groups-demo.com',
        content:
          'Prompt architecture question: are you versioning prompts as code or storing runtime prompt templates in DB with rollback? #prompting',
        comments: [
          {
            authorEmail: 'mia.rodriguez@groups-demo.com',
            content:
              'Both. Source-controlled defaults + DB overrides for fast iteration. Rollback is critical.',
            replies: [
              {
                authorEmail: 'ethan.lee@groups-demo.com',
                content: 'This hybrid model sounds clean. I will prototype it this week.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Cloud & DevOps Collective',
    category: 'Cloud Infrastructure',
    visibility: 'PUBLIC',
    description:
      'Category: Cloud Infrastructure. Real-world CI/CD, observability, Kubernetes cost control, and incident response practices.',
    ownerEmail: 'liam.chen@groups-demo.com',
    memberEmails: [
      'ava.patel@groups-demo.com',
      'ethan.lee@groups-demo.com',
      'lucas.brown@groups-demo.com',
      'grace.kim@groups-demo.com',
      'zoe.williams@groups-demo.com',
    ],
    posts: [
      {
        authorEmail: 'liam.chen@groups-demo.com',
        content:
          'Thread: What is your current strategy for reducing Kubernetes spend without hurting SLOs? #kubernetes #cloud',
        comments: [
          {
            authorEmail: 'lucas.brown@groups-demo.com',
            content:
              'Rightsizing + scheduled scale-down for non-prod gave us immediate 28% savings.',
            replies: [
              {
                authorEmail: 'grace.kim@groups-demo.com',
                content:
                  'We paired that with workload priority classes, which helped protect critical services.',
              },
            ],
          },
          {
            authorEmail: 'ethan.lee@groups-demo.com',
            content:
              'Track cost per request, not just cluster total. It aligns infra spend with product usage.',
            replies: [
              {
                authorEmail: 'liam.chen@groups-demo.com',
                content: 'Love this metric. It is easier to explain to leadership too.',
              },
            ],
          },
        ],
      },
      {
        authorEmail: 'zoe.williams@groups-demo.com',
        content:
          'How are teams balancing fast deploys with safer release confidence? We are experimenting with progressive delivery and synthetic checks.',
        comments: [
          {
            authorEmail: 'ava.patel@groups-demo.com',
            content:
              'Progressive delivery + auto rollback on error-budget burn worked well for us.',
            replies: [
              {
                authorEmail: 'zoe.williams@groups-demo.com',
                content: 'Thanks. Do you gate by p95 latency shifts too?',
              },
              {
                authorEmail: 'ava.patel@groups-demo.com',
                content: 'Yes, p95 and saturation are both part of rollback rules.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Product Strategy Forum',
    category: 'Product Management',
    visibility: 'PUBLIC',
    description:
      'Category: Product Management. Product strategy, prioritization frameworks, user research synthesis, and roadmap execution.',
    ownerEmail: 'mia.rodriguez@groups-demo.com',
    memberEmails: [
      'ava.patel@groups-demo.com',
      'noah.garcia@groups-demo.com',
      'sophia.turner@groups-demo.com',
      'grace.kim@groups-demo.com',
      'lucas.brown@groups-demo.com',
    ],
    posts: [
      {
        authorEmail: 'mia.rodriguez@groups-demo.com',
        content:
          'Discussion: How are you scoring opportunities beyond RICE when cross-team dependencies dominate delivery risk?',
        comments: [
          {
            authorEmail: 'sophia.turner@groups-demo.com',
            content:
              'We introduced a dependency risk multiplier. It improved forecast accuracy for launches.',
            replies: [
              {
                authorEmail: 'grace.kim@groups-demo.com',
                content: 'Would love a template if you can share one in the next post.',
              },
            ],
          },
        ],
      },
      {
        authorEmail: 'noah.garcia@groups-demo.com',
        content:
          'What cadence works best for roadmap updates in fast-moving teams: weekly or biweekly? We are seeing mixed feedback.',
        comments: [
          {
            authorEmail: 'lucas.brown@groups-demo.com',
            content:
              'Weekly async summary + biweekly sync worked best for us. Less meeting fatigue.',
            replies: [
              {
                authorEmail: 'noah.garcia@groups-demo.com',
                content: 'Great blend. I will trial that cadence next sprint cycle.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Design Systems Lab',
    category: 'Design & UX',
    visibility: 'PRIVATE',
    description:
      'Category: Design & UX. Private group for design systems practitioners sharing accessibility, tokens, and component governance patterns.',
    ownerEmail: 'grace.kim@groups-demo.com',
    memberEmails: [
      'zoe.williams@groups-demo.com',
      'sophia.turner@groups-demo.com',
      'mia.rodriguez@groups-demo.com',
      'ava.patel@groups-demo.com',
    ],
    posts: [
      {
        authorEmail: 'grace.kim@groups-demo.com',
        content:
          'How are you versioning design tokens across web and mobile? We are evaluating source-of-truth in a shared package.',
        comments: [
          {
            authorEmail: 'zoe.williams@groups-demo.com',
            content:
              'We use semantic token layers and publish versioned snapshots to both platforms.',
            replies: [
              {
                authorEmail: 'ava.patel@groups-demo.com',
                content:
                  'That approach reduced regressions for us when dark mode updates shipped.',
              },
            ],
          },
        ],
      },
      {
        authorEmail: 'sophia.turner@groups-demo.com',
        content:
          'Accessibility audit question: how do you enforce focus visibility and contrast in component PR checks?',
        comments: [
          {
            authorEmail: 'grace.kim@groups-demo.com',
            content:
              'Automated axe checks + visual snapshots for key states before merge.',
            replies: [
              {
                authorEmail: 'sophia.turner@groups-demo.com',
                content: 'Perfect, we are adding this to our CI this month.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Data Science Roundtable',
    category: 'Data Science',
    visibility: 'PUBLIC',
    description:
      'Category: Data Science. Statistical modeling, experiment analysis, causal inference, and data quality workflows.',
    ownerEmail: 'sophia.turner@groups-demo.com',
    memberEmails: [
      'ava.patel@groups-demo.com',
      'ethan.lee@groups-demo.com',
      'arjun.mehta@groups-demo.com',
      'lucas.brown@groups-demo.com',
      'noah.garcia@groups-demo.com',
    ],
    posts: [
      {
        authorEmail: 'sophia.turner@groups-demo.com',
        content:
          'What is your preferred approach for experiment guardrail metrics when product teams want fast rollout decisions?',
        comments: [
          {
            authorEmail: 'arjun.mehta@groups-demo.com',
            content:
              'We keep a strict set: retention, crash rate, latency, and support tickets as rollout blockers.',
            replies: [
              {
                authorEmail: 'sophia.turner@groups-demo.com',
                content: 'Great list. We are adding support tickets too.',
              },
            ],
          },
        ],
      },
      {
        authorEmail: 'noah.garcia@groups-demo.com',
        content:
          'Can anyone share war stories on data contract failures between analytics and backend teams?',
        comments: [
          {
            authorEmail: 'ethan.lee@groups-demo.com',
            content:
              'Schema versioning with contract tests saved us from repeated tracking breakages.',
            replies: [
              {
                authorEmail: 'lucas.brown@groups-demo.com',
                content: 'Same. Contract tests should be mandatory in event pipelines.',
              },
            ],
          },
        ],
      },
    ],
  },
]

async function ensureUsers() {
  const passwordHash = await bcrypt.hash('groups1234', 10)

  for (const user of seedUsers) {
    const existing = await prisma.user.findUnique({ where: { email: user.email } })
    if (existing) continue

    await prisma.user.create({
      data: {
        email: user.email,
        name: user.name,
        passwordHash,
        image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.email)}`,
      },
    })
  }
}

async function seedGroupsAndDiscussions() {
  const usersByEmail = new Map<string, { id: string; name: string | null }>()

  for (const user of seedUsers) {
    const row = await prisma.user.findUnique({
      where: { email: user.email },
      select: { id: true, name: true },
    })

    if (!row) {
      throw new Error(`Missing seed user: ${user.email}`)
    }

    usersByEmail.set(user.email, row)
  }

  for (const groupSeed of groupSeeds) {
    const owner = usersByEmail.get(groupSeed.ownerEmail)
    if (!owner) throw new Error(`Missing owner user: ${groupSeed.ownerEmail}`)

    const existingGroup = await prisma.group.findFirst({
      where: {
        name: groupSeed.name,
        ownerId: owner.id,
        deletedAt: null,
      },
      select: { id: true },
    })

    const group = existingGroup
      ? await prisma.group.update({
          where: { id: existingGroup.id },
          data: {
            description: groupSeed.description,
            visibility: groupSeed.visibility,
          },
          select: { id: true },
        })
      : await prisma.group.create({
          data: {
            name: groupSeed.name,
            description: groupSeed.description,
            visibility: groupSeed.visibility,
            ownerId: owner.id,
          },
          select: { id: true },
        })

    const membershipEmails = [groupSeed.ownerEmail, ...groupSeed.memberEmails]

    for (const email of membershipEmails) {
      const member = usersByEmail.get(email)
      if (!member) continue

      await prisma.groupMember.upsert({
        where: {
          groupId_userId: {
            groupId: group.id,
            userId: member.id,
          },
        },
        update: {
          status: 'ACTIVE',
          role: email === groupSeed.ownerEmail ? 'OWNER' : 'MEMBER',
        },
        create: {
          groupId: group.id,
          userId: member.id,
          status: 'ACTIVE',
          role: email === groupSeed.ownerEmail ? 'OWNER' : 'MEMBER',
        },
      })
    }

    await prisma.comment.deleteMany({
      where: {
        post: {
          groupId: group.id,
        },
      },
    })

    await prisma.post.deleteMany({
      where: { groupId: group.id },
    })

    for (const postSeed of groupSeed.posts) {
      const author = usersByEmail.get(postSeed.authorEmail)
      if (!author) continue

      const post = await prisma.post.create({
        data: {
          authorId: author.id,
          groupId: group.id,
          content: postSeed.content,
          visibility: 'PUBLIC',
        },
      })

      for (const commentSeed of postSeed.comments) {
        const commentAuthor = usersByEmail.get(commentSeed.authorEmail)
        if (!commentAuthor) continue

        const parentComment = await prisma.comment.create({
          data: {
            postId: post.id,
            authorId: commentAuthor.id,
            content: commentSeed.content,
          },
        })

        for (const replySeed of commentSeed.replies) {
          const replyAuthor = usersByEmail.get(replySeed.authorEmail)
          if (!replyAuthor) continue

          await prisma.comment.create({
            data: {
              postId: post.id,
              authorId: replyAuthor.id,
              parentId: parentComment.id,
              content: replySeed.content,
            },
          })
        }
      }
    }
  }
}

async function main() {
  console.log('Seeding groups discussions data...')
  await ensureUsers()
  await seedGroupsAndDiscussions()
  console.log('Done: groups, members, posts, comments, and replies seeded.')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
