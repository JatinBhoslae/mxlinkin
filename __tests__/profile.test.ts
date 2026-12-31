import {
  calculateProfileCompleteness,
  getCompletenessLevel,
  getNextProfileAction,
  formatSkillEndorsements,
  getTopSkills,
  calculateSkillRelevance,
  formatRecommendations,
  getRecommendationStats,
  calculateProfileBadges,
  validateProfileData,
  validateExperienceData,
  getDefaultVisibility,
  isProfileVisibleTo,
  getVisibleSections,
} from '@/lib/profile-utils'

describe('Profile Utility Functions', () => {
  // Test Profile Completeness
  describe('calculateProfileCompleteness', () => {
    it('should calculate profile completeness correctly', () => {
      const profile = {
        headline: 'Software Engineer',
        about: 'Experienced developer...',
        photoUrl: 'https://example.com/photo.jpg',
        experiences: [{ title: 'Engineer' }],
        educations: [{ school: 'MIT' }],
        skills: [{ name: 'JavaScript' }],
        certifications: [{ name: 'AWS' }],
        publications: [{ title: 'Article' }],
        projects: [{ title: 'Project' }],
      }

      const result = calculateProfileCompleteness(profile)

      expect(result).toHaveProperty('percentage')
      expect(result).toHaveProperty('completedSections')
      expect(result).toHaveProperty('missingSections')
      expect(result.percentage).toBeGreaterThan(0)
      expect(result.percentage).toBeLessThanOrEqual(100)
    })

    it('should return 0 for empty profile', () => {
      const emptyProfile = {}
      const result = calculateProfileCompleteness(emptyProfile)

      expect(result.percentage).toBe(0)
      expect(result.completedSections).toHaveLength(0)
    })

    it('should weigh sections correctly', () => {
      const fullProfile = {
        headline: 'CEO',
        about: 'About me with enough detail to pass the minimum length requirement for completeness.',
        photoUrl: 'photo.jpg',
        experiences: [{ title: 'CTO' }, { title: 'Engineer' }],
        educations: [{ school: 'MIT' }],
        skills: [{ name: 'Leadership' }, { name: 'Strategy' }, { name: 'Vision' }, { name: 'Operations' }],
        certifications: [{ name: 'MBA' }],
        publications: [{ title: 'Article' }],
        projects: [{ title: 'Project' }],
      }

      const result = calculateProfileCompleteness(fullProfile)
      expect(result.percentage).toBeGreaterThan(80)
    })
  })

  // Test Completeness Levels
  describe('getCompletenessLevel', () => {
    it('should return correct level for 0% completeness', () => {
      const level = getCompletenessLevel(0)
      expect(level.level).toBe('Beginner')
      expect(level.color).toBeDefined()
      expect(level.icon).toBeDefined()
    })

    it('should return correct level for 50% completeness', () => {
      const level = getCompletenessLevel(50)
      expect(['Beginner', 'Intermediate']).toContain(level.level)
    })

    it('should return correct level for 100% completeness', () => {
      const level = getCompletenessLevel(100)
      expect(level.level).toBe('Complete')
    })

    it('should have color and icon properties', () => {
      const level = getCompletenessLevel(75)
      expect(level).toHaveProperty('color')
      expect(level).toHaveProperty('icon')
      expect(level).toHaveProperty('description')
    })
  })

  // Test Next Profile Action
  describe('getNextProfileAction', () => {
    it('should suggest adding headline for low completeness', () => {
      const action = getNextProfileAction({ percentage: 5, score: 5, level: 'beginner', completedSections: [], missingSections: ['headline'] })
      expect(action).toBeDefined()
      expect(action).toMatch(/headline|about|photo/i)
    })

    it('should suggest adding experience for medium completeness', () => {
      const completeness = {
        percentage: 30,
        score: 30,
        level: 'intermediate' as const,
        completedSections: ['headline', 'about', 'photo'],
        missingSections: ['experience', 'education', 'skills'],
      }
      const action = getNextProfileAction(completeness)
      expect(action).toBeDefined()
    })

    it('should provide motivational message for high completeness', () => {
      const completeness = {
        percentage: 90,
        score: 90,
        level: 'expert' as const,
        completedSections: ['headline', 'about', 'photo', 'experience', 'education'],
        missingSections: [],
      }
      const action = getNextProfileAction(completeness)
      expect(action).toBeDefined()
      expect(action.length).toBeGreaterThan(0)
    })
  })

  // Test Skill Endorsement Formatting
  describe('formatSkillEndorsements', () => {
    it('should format skills with endorsements', () => {
      const skills = [
        {
          id: '1',
          name: 'JavaScript',
          endorsements: [
            { endorserId: 'u1', endorser: { name: 'John' } },
            { endorserId: 'u2', endorser: { name: 'Jane' } }
          ],
        },
      ]

      const formatted = formatSkillEndorsements(skills)
      expect(Array.isArray(formatted)).toBe(true)
      expect(formatted[0]).toHaveProperty('skillName')
      expect(formatted[0]).toHaveProperty('endorsementCount')
    })

    it('should handle empty skills array', () => {
      const formatted = formatSkillEndorsements([])
      expect(Array.isArray(formatted)).toBe(true)
      expect(formatted).toHaveLength(0)
    })
  })

  // Test Top Skills
  describe('getTopSkills', () => {
    it('should return top skills sorted by endorsements', () => {
      const skills = [
        {
          id: '1',
          name: 'JavaScript',
          endorsements: Array.from({ length: 50 }, (_, i) => ({ endorserId: `u${i}` }))
        },
        {
          id: '2',
          name: 'Python',
          endorsements: Array.from({ length: 30 }, (_, i) => ({ endorserId: `p${i}` }))
        },
        {
          id: '3',
          name: 'TypeScript',
          endorsements: Array.from({ length: 80 }, (_, i) => ({ endorserId: `t${i}` }))
        },
      ]

      const topSkills = getTopSkills(skills, 2)
      expect(topSkills).toHaveLength(2)
      expect(topSkills[0].skillId).toBe('3') // TypeScript with 80 endorsements
      expect(topSkills[1].skillId).toBe('1') // JavaScript with 50 endorsements
    })

    it('should respect limit parameter', () => {
      const skills = Array.from({ length: 20 }, (_, i) => ({
        id: `${i}`,
        name: `Skill ${i}`,
        endorsementCount: i,
      }))

      const topSkills = getTopSkills(skills, 5)
      expect(topSkills.length).toBeLessThanOrEqual(5)
    })

    it('should handle empty skills array', () => {
      const topSkills = getTopSkills([], 10)
      expect(topSkills).toHaveLength(0)
    })
  })

  // Test Skill Relevance
  describe('calculateSkillRelevance', () => {
    it('should calculate relevance percentage', () => {
      const userSkills = ['JavaScript', 'Python', 'React']
      const jobSkills = ['JavaScript', 'React', 'TypeScript']

      const relevance = calculateSkillRelevance(userSkills, jobSkills)
      expect(relevance).toBeGreaterThanOrEqual(0)
      expect(relevance).toBeLessThanOrEqual(100)
    })

    it('should return 100 for perfect match', () => {
      const userSkills = ['JavaScript', 'React']
      const jobSkills = ['JavaScript', 'React']

      const relevance = calculateSkillRelevance(userSkills, jobSkills)
      expect(relevance).toBe(100)
    })

    it('should return 0 for no match', () => {
      const userSkills = ['JavaScript']
      const jobSkills = ['Go', 'Rust']

      const relevance = calculateSkillRelevance(userSkills, jobSkills)
      expect(relevance).toBe(0)
    })
  })

  // Test Recommendation Formatting
  describe('formatRecommendations', () => {
    it('should format recommendations correctly', () => {
      const recs = [
        {
          id: '1',
          content: 'Great colleague',
          giverName: 'John',
          relationship: 'manager',
          isPublic: true,
          createdAt: '2024-01-01',
        },
      ]

      const formatted = formatRecommendations(recs)
      expect(Array.isArray(formatted)).toBe(true)
      expect(formatted[0]).toHaveProperty('content')
      expect(formatted[0]).toHaveProperty('giverName')
    })
  })

  // Test Recommendation Stats
  describe('getRecommendationStats', () => {
    it('should calculate stats correctly', () => {
      const recs = [
        { isPublic: true, createdAt: new Date().toISOString() },
        { isPublic: false, createdAt: new Date().toISOString() },
        { isPublic: true, createdAt: new Date(Date.now() - 60 * 24 * 60 * 1000).toISOString() }, // 60 days ago
      ]

      const stats = getRecommendationStats(recs as any)
      expect(stats).toHaveProperty('total')
      expect(stats).toHaveProperty('publicCount')
      expect(stats).toHaveProperty('recentCount')
      expect(stats.total).toBe(3)
      expect(stats.publicCount).toBe(2)
    })

    it('should handle empty recommendations', () => {
      const stats = getRecommendationStats([])
      expect(stats.total).toBe(0)
      expect(stats.publicCount).toBe(0)
    })
  })

  // Test Profile Badges
  describe('calculateProfileBadges', () => {
    it('should calculate badges based on profile completeness', () => {
      const profile = {
        completeness: { percentage: 100, score: 100, level: 'expert' },
        updatedAt: new Date(),
        createdAt: new Date(),
        user: { emailVerified: true },
        skills: Array.from({ length: 5 }, () => ({ endorsements: [] })),
        experiences: Array.from({ length: 3 }, () => ({ title: 'Role' })),
        recommendationsReceived: Array.from({ length: 3 }, () => ({ id: 'r' })),
      }

      const badges = calculateProfileBadges(profile)
      expect(Array.isArray(badges)).toBe(true)
      expect(badges.length).toBeGreaterThan(0)
    })

    it('should have correct badge structure', () => {
      const profile = { headline: 'Developer', about: 'Experienced' }
      const badges = calculateProfileBadges(profile)

      badges.forEach(badge => {
        expect(badge).toHaveProperty('name')
        expect(badge).toHaveProperty('description')
        expect(badge).toHaveProperty('icon')
      })
    })
  })

  // Test Data Validation
  describe('validateProfileData', () => {
    it('should validate correct profile data', () => {
      const validProfile = {
        headline: 'Software Engineer',
        email: 'test@example.com',
      }

      const result = validateProfileData(validProfile)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should reject invalid email', () => {
      const invalidProfile = {
        customUrl: 'invalid url'
      }

      const result = validateProfileData(invalidProfile)
      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('should validate presence of headline', () => {
      const profileWithoutHeadline = { about: 'Some text' }
      const result = validateProfileData(profileWithoutHeadline)

      // Headline should be optional but nice to have
      expect(result.isValid).toBe(true)
    })
  })

  // Test Experience Data Validation
  describe('validateExperienceData', () => {
    it('should validate correct experience data', () => {
      const experience = {
        title: 'Senior Engineer',
        company: 'Tech Corp',
        startDate: '2020-01-01',
      }

      const result = validateExperienceData(experience)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should reject missing required fields', () => {
      const invalidExperience = {
        title: 'Engineer',
        // missing company and startDate
      }

      const result = validateExperienceData(invalidExperience as any)
      expect(result.isValid).toBe(false)
    })

    it('should validate date format', () => {
      const experience = {
        title: 'Engineer',
        company: 'Company',
        startDate: '2022-01-01',
        endDate: '2021-01-01'
      }

      const result = validateExperienceData(experience as any)
      expect(result.isValid).toBe(false)
    })
  })

  // Test Visibility Functions
  describe('getDefaultVisibility', () => {
    it('should return default visibility settings', () => {
      const visibility = getDefaultVisibility()

      expect(visibility).toHaveProperty('isPublic')
      expect(visibility).toHaveProperty('showExperience')
      expect(visibility).toHaveProperty('showEducation')
      expect(visibility).toHaveProperty('showSkills')
      expect(visibility).toHaveProperty('allowRecommendations')
      expect(visibility.isPublic).toBe(true)
      expect(visibility.showExperience).toBe(true)
    })
  })

  describe('isProfileVisibleTo', () => {
    it('should be true for public profile and any viewer', () => {
      const profile = { isPublic: true }
      const result = isProfileVisibleTo(profile as any, 'viewer-id', 'owner-id')

      expect(result).toBe(true)
    })

    it('should be true for owner viewing own profile', () => {
      const profile = { isPublic: false }
      const result = isProfileVisibleTo(profile as any, 'user-id', 'user-id')

      expect(result).toBe(true)
    })

    it('should be false for private profile to others', () => {
      const profile = { isPublic: false, connections: [] }
      const result = isProfileVisibleTo(profile as any, 'viewer-id', 'owner-id')

      expect(result).toBe(false)
    })
  })

  describe('getVisibleSections', () => {
    it('should return visibility map for sections', () => {
      const profile = { experience: [{ title: 'Role' }] }
      const settings = getDefaultVisibility()

      const visible = getVisibleSections(profile as any, settings)
      expect(visible).toHaveProperty('experience')
      expect(typeof visible.experience).toBe('boolean')
      expect(visible.experience).toBe(true)
    })
  })
})
