import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedTrendingData() {
  console.log('🌱 Seeding trending analytics data...');

  try {
    // Create trending metrics for different timeframes
    const metric24h = await prisma.trendingMetric.create({
      data: {
        timeframe: '24H',
        timestamp: new Date(),
        totalPosts: 15420,
        totalEngagement: 342500,
        avgEngagementRate: 22.2,
        uniqueCreators: 8934,
      },
    });

    const metric7d = await prisma.trendingMetric.create({
      data: {
        timeframe: '7D',
        timestamp: new Date(),
        totalPosts: 98340,
        totalEngagement: 2145000,
        avgEngagementRate: 21.8,
        uniqueCreators: 45789,
      },
    });

    console.log('✓ Created trending metrics');

    // Create trending topics
    const trendingTopics = await prisma.trendingTopic.createMany({
      data: [
        {
          topic: 'AI Revolution',
          category: 'Technology',
          viralityScore: 92.5,
          engagementCount: 45230,
          postCount: 892,
          uniqueUsers: 3421,
          trendStrength: 'VIRAL',
          momentum: 78.4,
          sentimentScore: 0.82,
          peakTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
          relatedHashtags: ['#AI', '#MachineLearning', '#Technology', '#Innovation'],
          metricId: metric24h.id,
        },
        {
          topic: 'Remote Work Culture',
          category: 'Business',
          viralityScore: 78.3,
          engagementCount: 32100,
          postCount: 654,
          uniqueUsers: 2891,
          trendStrength: 'STRONG',
          momentum: 45.2,
          sentimentScore: 0.65,
          peakTime: new Date(Date.now() - 5 * 60 * 60 * 1000),
          relatedHashtags: ['#RemoteWork', '#WFH', '#WorkLifeBalance', '#Productivity'],
          metricId: metric24h.id,
        },
        {
          topic: 'Climate Tech Startups',
          category: 'Sustainability',
          viralityScore: 71.8,
          engagementCount: 28450,
          postCount: 523,
          uniqueUsers: 2342,
          trendStrength: 'STRONG',
          momentum: 62.1,
          sentimentScore: 0.78,
          peakTime: new Date(Date.now() - 3 * 60 * 60 * 1000),
          relatedHashtags: ['#ClimateTech', '#Sustainability', '#GreenTech', '#CleanEnergy'],
          metricId: metric24h.id,
        },
        {
          topic: 'Web3 & Blockchain',
          category: 'Technology',
          viralityScore: 68.5,
          engagementCount: 24780,
          postCount: 478,
          uniqueUsers: 2156,
          trendStrength: 'MODERATE',
          momentum: 38.9,
          sentimentScore: 0.55,
          peakTime: new Date(Date.now() - 6 * 60 * 60 * 1000),
          relatedHashtags: ['#Web3', '#Blockchain', '#Crypto', '#NFT'],
          metricId: metric24h.id,
        },
        {
          topic: 'Mental Health at Work',
          category: 'Wellness',
          viralityScore: 65.2,
          engagementCount: 21340,
          postCount: 412,
          uniqueUsers: 1923,
          trendStrength: 'MODERATE',
          momentum: 52.3,
          sentimentScore: 0.71,
          peakTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
          relatedHashtags: ['#MentalHealth', '#Wellness', '#WorkplaceWellness', '#SelfCare'],
          metricId: metric24h.id,
        },
      ],
    });

    console.log(`✓ Created ${trendingTopics.count} trending topics`);

    // Create hashtag metrics
    const hashtagMetrics = await prisma.hashtagMetric.createMany({
      data: [
        {
          hashtag: '#AI',
          postCount: 12456,
          engagementCount: 345670,
          uniqueUsers: 8923,
          growthRate24h: 34.5,
          growthRate7d: 156.7,
          viralityScore: 94.2,
          sentiment: 'POSITIVE',
          topInfluencers: ['user-1', 'user-2', 'user-3'],
          relatedHashtags: ['#MachineLearning', '#DeepLearning', '#Tech'],
          peakHours: [9, 10, 14, 15, 20],
          avgEngagementScore: 27.8,
        },
        {
          hashtag: '#RemoteWork',
          postCount: 8934,
          engagementCount: 234560,
          uniqueUsers: 6712,
          growthRate24h: 28.3,
          growthRate7d: 89.4,
          viralityScore: 82.1,
          sentiment: 'POSITIVE',
          topInfluencers: ['user-4', 'user-5', 'user-6'],
          relatedHashtags: ['#WFH', '#DigitalNomad', '#FlexibleWork'],
          peakHours: [8, 9, 12, 17, 18],
          avgEngagementScore: 26.2,
        },
        {
          hashtag: '#Sustainability',
          postCount: 7123,
          engagementCount: 189340,
          uniqueUsers: 5234,
          growthRate24h: 31.2,
          growthRate7d: 112.5,
          viralityScore: 76.8,
          sentiment: 'POSITIVE',
          topInfluencers: ['user-7', 'user-8', 'user-9'],
          relatedHashtags: ['#ClimateAction', '#GreenEnergy', '#ESG'],
          peakHours: [10, 11, 15, 19, 20],
          avgEngagementScore: 26.6,
        },
        {
          hashtag: '#CareerGrowth',
          postCount: 6789,
          engagementCount: 167890,
          uniqueUsers: 4892,
          growthRate24h: 22.1,
          growthRate7d: 78.3,
          viralityScore: 71.5,
          sentiment: 'POSITIVE',
          topInfluencers: ['user-10', 'user-11', 'user-12'],
          relatedHashtags: ['#ProfessionalDevelopment', '#Leadership', '#Skills'],
          peakHours: [8, 12, 13, 17, 21],
          avgEngagementScore: 24.7,
        },
        {
          hashtag: '#TechNews',
          postCount: 5678,
          engagementCount: 145230,
          uniqueUsers: 4123,
          growthRate24h: 18.9,
          growthRate7d: 65.2,
          viralityScore: 68.3,
          sentiment: 'NEUTRAL',
          topInfluencers: ['user-13', 'user-14', 'user-15'],
          relatedHashtags: ['#Technology', '#Innovation', '#StartupNews'],
          peakHours: [9, 10, 14, 16, 20],
          avgEngagementScore: 25.6,
        },
      ],
    });

    console.log(`✓ Created ${hashtagMetrics.count} hashtag metrics`);

    // Create trending predictions
    const predictions = await prisma.trendingPrediction.createMany({
      data: [
        {
          topic: 'Quantum Computing Breakthroughs',
          category: 'Technology',
          predictedViralityScore: 88.5,
          confidence: 0.82,
          timeframeHours: 24,
          contributingFactors: [
            'Recent Google announcement',
            'High engagement from tech leaders',
            'Growing interest in quantum tech',
          ],
          estimatedPeakTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
          estimatedEngagement: 45000,
          relatedTrends: ['#AI', '#Technology', '#Innovation'],
        },
        {
          topic: '4-Day Work Week',
          category: 'Business',
          predictedViralityScore: 76.3,
          confidence: 0.75,
          timeframeHours: 48,
          contributingFactors: [
            'Multiple companies adopting',
            'Positive sentiment from employees',
            'Media coverage increasing',
          ],
          estimatedPeakTime: new Date(Date.now() + 48 * 60 * 60 * 1000),
          estimatedEngagement: 32000,
          relatedTrends: ['#RemoteWork', '#WorkLifeBalance', '#Future of Work'],
        },
        {
          topic: 'Green Hydrogen Energy',
          category: 'Sustainability',
          predictedViralityScore: 72.1,
          confidence: 0.68,
          timeframeHours: 72,
          contributingFactors: [
            'New government policies',
            'Investment announcements',
            'Climate conference discussions',
          ],
          estimatedPeakTime: new Date(Date.now() + 72 * 60 * 60 * 1000),
          estimatedEngagement: 28000,
          relatedTrends: ['#Sustainability', '#CleanEnergy', '#ClimateTech'],
        },
      ],
    });

    console.log(`✓ Created ${predictions.count} trend predictions`);

    // Create trending alerts
    const alerts = await prisma.trendingAlert.createMany({
      data: [
        {
          type: 'VIRAL_TREND',
          severity: 'HIGH',
          title: 'AI Revolution Going Viral',
          message: 'The topic "AI Revolution" has reached viral status with 92.5% virality score',
          topic: 'AI Revolution',
          actionUrl: '/trending?topic=ai-revolution',
          isRead: false,
          metadata: {
            viralityScore: 92.5,
            trendStrength: 'VIRAL',
            engagementCount: 45230,
          },
        },
        {
          type: 'INFLUENCER_SURGE',
          severity: 'MEDIUM',
          title: 'High Influencer Activity Detected',
          message: 'Top influencers showing increased activity in Tech category',
          topic: 'Technology',
          actionUrl: '/trending?tab=influencers',
          isRead: false,
          metadata: {
            category: 'Technology',
            influencerCount: 42,
          },
        },
        {
          type: 'TREND_PREDICTION',
          severity: 'MEDIUM',
          title: 'New Trend Predicted: Quantum Computing',
          message: 'AI predicts "Quantum Computing Breakthroughs" will trend within 24 hours',
          topic: 'Quantum Computing Breakthroughs',
          actionUrl: '/trending?tab=predictions',
          isRead: false,
          metadata: {
            confidence: 0.82,
            estimatedPeak: '24 hours',
          },
        },
      ],
    });

    console.log(`✓ Created ${alerts.count} trending alerts`);

    console.log('✅ Trending analytics data seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding trending data:', error);
    throw error;
  }
}

// Main seed function
async function main() {
  try {
    await seedTrendingData();
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
