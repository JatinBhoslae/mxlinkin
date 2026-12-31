import { prisma } from '../db'

export type AtsProvider = 'greenhouse' | 'lever' | 'workday' | 'bamboohr'

export interface AtsJobSync {
  externalId: string
  title: string
  department?: string
  location?: string
  status: string
  metadata?: Record<string, any>
}

export interface AtsApplicationSync {
  externalId: string
  candidateId: string
  jobExternalId: string
  status: string
  appliedAt: Date
  metadata?: Record<string, any>
}

export async function saveAtsIntegration(
  companyId: string,
  provider: AtsProvider,
  apiKey: string,
  webhookUrl?: string,
  fieldMappings?: Record<string, string>
) {
  await prisma.$executeRaw`
    INSERT INTO "AtsIntegration" ("companyId", "provider", "apiKey", "webhookUrl", "fieldMappings", "isActive")
    VALUES (${companyId}::uuid, ${provider}, ${apiKey}, ${webhookUrl || null}, ${JSON.stringify(fieldMappings || {})}::jsonb, true)
    ON CONFLICT ("companyId", "provider")
    DO UPDATE SET
      "apiKey" = EXCLUDED."apiKey",
      "webhookUrl" = EXCLUDED."webhookUrl",
      "fieldMappings" = EXCLUDED."fieldMappings",
      "isActive" = true,
      "updatedAt" = NOW()
  `
}

export async function getAtsIntegration(companyId: string, provider: AtsProvider) {
  const results = await prisma.$queryRaw<any[]>`
    SELECT * FROM "AtsIntegration"
    WHERE "companyId" = ${companyId}::uuid AND "provider" = ${provider} AND "isActive" = true
  `
  return results[0] || null
}

export async function syncJobsFromAts(companyId: string, provider: AtsProvider) {
  const integration = await getAtsIntegration(companyId, provider)
  if (!integration) {
    throw new Error('ATS integration not found')
  }

  let jobs: AtsJobSync[] = []

  if (provider === 'greenhouse') {
    jobs = await fetchGreenhouseJobs(integration.apiKey)
  } else if (provider === 'lever') {
    jobs = await fetchLeverJobs(integration.apiKey)
  } else if (provider === 'workday') {
    jobs = await fetchWorkdayJobs(integration.apiKey)
  }

  // Sync jobs to database
  for (const job of jobs) {
    await prisma.companyJob.upsert({
      where: {
        id: job.externalId, // Assuming externalId maps to our job ID
      },
      create: {
        id: job.externalId,
        companyId,
        title: job.title,
        department: job.department,
        location: job.location,
        status: job.status === 'open' ? 'OPEN' : 'CLOSED',
        employmentType: 'FULL_TIME',
        jobType: 'ONSITE',
      },
      update: {
        status: job.status === 'open' ? 'OPEN' : 'CLOSED',
        updatedAt: new Date(),
      },
    })
  }

  await prisma.$executeRaw`
    UPDATE "AtsIntegration"
    SET "lastSyncAt" = NOW()
    WHERE "id" = ${integration.id}::uuid
  `

  return jobs.length
}

async function fetchGreenhouseJobs(apiKey: string): Promise<AtsJobSync[]> {
  const response = await fetch('https://harvest.greenhouse.io/v1/jobs', {
    headers: {
      'Authorization': `Basic ${Buffer.from(apiKey + ':').toString('base64')}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Greenhouse API error: ${response.statusText}`)
  }

  const data = await response.json()
  return data.map((job: any) => ({
    externalId: job.id.toString(),
    title: job.name,
    department: job.departments?.[0]?.name,
    location: job.offices?.[0]?.name,
    status: job.status,
    metadata: job,
  }))
}

async function fetchLeverJobs(apiKey: string): Promise<AtsJobSync[]> {
  const response = await fetch('https://api.lever.co/v1/postings', {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Lever API error: ${response.statusText}`)
  }

  const data = await response.json()
  return data.data.map((job: any) => ({
    externalId: job.id,
    title: job.text,
    department: job.categories?.department,
    location: job.categories?.location,
    status: job.state,
    metadata: job,
  }))
}

async function fetchWorkdayJobs(_apiKey: string): Promise<AtsJobSync[]> {
  // Workday uses a tenant-specific SOAP/REST API that requires enterprise credentials.
  // We return an empty list and surface a clear message so callers know the integration
  // is pending configuration rather than silently failing.
  console.warn('Workday ATS integration requires tenant-specific setup. See docs/ENTERPRISE_ANALYTICS_API_CONTRACT.md for steps.')
  return []
}

export async function handleAtsWebhook(
  provider: AtsProvider,
  payload: any
) {
  // Process webhook based on provider
  if (provider === 'greenhouse') {
    return await processGreenhouseWebhook(payload)
  } else if (provider === 'lever') {
    return await processLeverWebhook(payload)
  }

  throw new Error('Unsupported ATS provider')
}

async function processGreenhouseWebhook(payload: any) {
  const { action, payload: data } = payload

  if (action === 'candidate_stage_change') {
    // Update application status
    const applicationId = data.application?.id
    const newStage = data.application?.current_stage?.name

    // Map stage to status
    let status: string
    if (newStage?.toLowerCase().includes('rejected')) {
      status = 'REJECTED'
    } else if (newStage?.toLowerCase().includes('hired')) {
      status = 'ACCEPTED'
    } else {
      status = 'REVIEWED'
    }

    // Update matching JobApplication rows in the database
    if (applicationId) {
      // Greenhouse applicationId is stored in metadata; match on externalId or metadata field
      await prisma.$executeRaw`
        UPDATE "JobApplication"
        SET status = ${status}::\"ApplicationStatus\",
            "updatedAt" = NOW()
        WHERE metadata->>'greenhouseApplicationId' = ${String(applicationId)}
      `
    }
  }
}

async function processLeverWebhook(payload: any) {
  const { event, data } = payload

  if (event === 'candidateStageChange') {
    // Similar processing for Lever
  }
}

export async function disconnectAts(companyId: string, provider: AtsProvider) {
  await prisma.$executeRaw`
    UPDATE "AtsIntegration"
    SET "isActive" = false
    WHERE "companyId" = ${companyId}::uuid AND "provider" = ${provider}
  `
}
