export interface Experience {
  id: string
  title: string
  company: string
  location?: string
  startDate: string
  endDate?: string
  current: boolean
  description?: string
}

export interface Education {
  id: string
  school: string
  degree: string
  field: string
  startDate: string
  endDate?: string
  description?: string
}

export interface Skill {
  name: string
  endorsements: number
}

export interface Recommendation {
  id: string
  from: {
    id: string
    name: string
    image: string | null
    headline?: string
  },
  text: string
  relationship: 'colleague' | 'manager' | 'direct_report' | 'other'
  createdAt: string
}

export interface ProfileData {
  id: string
  email: string
  name: string | null
  image: string | null
  profile: {
    headline: string | null
    bio: string | null
    location: string | null
    skills: string[]
    experiences: Experience[]
    educations: Education[]
  } | null
}

export interface PublicProfile extends ProfileData {
  mutualConnections: number
  connectionStatus?: 'connected' | 'pending' | 'none'
  recommendations: Recommendation[]
}
