export interface CompanySummary {
  id: string
  name: string
  tagline: string
  description: string
  industry: string
  size: string
  location: string
  headquarters: string
  founded: string
  website?: string
  logo?: string
  banner?: string
  followerCount: number
  employeeCount: number | null
  jobCount: number
}

export interface CompanyApiRecord {
  id: string
  name: string
  tagline: string | null
  description: string | null
  industry: string | null
  companySize: string | null
  location: string | null
  headquarters: string | null
  founded: string | null
  website: string | null
  logoUrl: string | null
  bannerUrl: string | null
  isFollowing?: boolean
  _count?: {
    followers?: number
    jobs?: number
  }
}

export function toCompanySummary(record: CompanyApiRecord): CompanySummary {
  const companySize = record.companySize?.trim()

  return {
    id: record.id,
    name: record.name,
    tagline: record.tagline || '',
    description: record.description || '',
    industry: record.industry || 'Industry not listed',
    size: companySize
      ? (/\bemployees?\b/i.test(companySize) ? companySize : `${companySize} employees`)
      : 'Company size not listed',
    location: record.location || 'Location not listed',
    headquarters: record.headquarters || record.location || 'Not listed',
    founded: record.founded || 'Not listed',
    website: record.website || undefined,
    logo: record.logoUrl || undefined,
    banner: record.bannerUrl || undefined,
    followerCount: record._count?.followers || 0,
    employeeCount: null,
    jobCount: record._count?.jobs || 0,
  }
}

export const companyDirectory: CompanySummary[] = [
  {
    id: '1',
    name: 'TechCorp Industries',
    tagline: 'Building the future of technology',
    description: 'TechCorp Industries is a leading technology company specializing in innovative software solutions, cloud computing, and artificial intelligence. Our mission is to empower businesses worldwide with cutting-edge technology that drives growth and efficiency.',
    industry: 'Technology',
    size: '10,001+ employees',
    location: 'San Francisco, CA',
    headquarters: 'San Francisco Bay Area',
    founded: '2010',
    website: 'https://techcorp.example.com',
    followerCount: 125430,
    employeeCount: 15234,
    jobCount: 45,
  },
  {
    id: '2',
    name: 'FinEdge Capital',
    tagline: 'Modern finance for global markets',
    description: 'FinEdge Capital builds modern financial products and services, combining quantitative research, risk management, and technology for global markets.',
    industry: 'Finance',
    size: '501-1000 employees',
    location: 'New York, NY',
    headquarters: 'New York, NY',
    founded: '2015',
    website: 'https://finedge.example.com',
    followerCount: 58210,
    employeeCount: 820,
    jobCount: 18,
  },
  {
    id: '3',
    name: 'HealthBridge Labs',
    tagline: 'Connecting care with technology',
    description: 'HealthBridge Labs develops digital health platforms that connect patients and providers through telemedicine, care coordination, and analytics.',
    industry: 'Healthcare',
    size: '201-500 employees',
    location: 'Austin, TX',
    headquarters: 'Austin, TX',
    founded: '2018',
    website: 'https://healthbridge.example.com',
    followerCount: 32450,
    employeeCount: 340,
    jobCount: 12,
  },
  {
    id: '4',
    name: 'RemoteFirst Studios',
    tagline: 'Fully distributed product teams',
    description: 'RemoteFirst Studios builds software products with distributed teams and a remote-first approach to collaboration.',
    industry: 'Technology',
    size: '51-200 employees',
    location: 'Remote',
    headquarters: 'Remote',
    founded: '2020',
    website: 'https://remotefirst.example.com',
    followerCount: 18420,
    employeeCount: 120,
    jobCount: 6,
  },
  {
    id: '5',
    name: 'EduNova',
    tagline: 'Learning for the modern workforce',
    description: 'EduNova helps people build in-demand skills through cohort courses, learning platforms, and professional certifications.',
    industry: 'Education',
    size: '201-500 employees',
    location: 'London, UK',
    headquarters: 'London, UK',
    founded: '2017',
    website: 'https://edunova.example.com',
    followerCount: 26890,
    employeeCount: 260,
    jobCount: 9,
  },
]
