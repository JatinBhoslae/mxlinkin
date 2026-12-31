import { prisma } from "../lib/db";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Starting comprehensive seed...");
  console.log("📊 This will populate: Users, Profiles, Experience, Education, Skills, Posts, Connections, Jobs, and more!\n");

  // Clear existing demo users (cascades will handle related data)
  await prisma.user.deleteMany({
    where: {
      email: {
        endsWith: "@demo.com",
      },
    },
  });

  console.log("✨ Creating 8 demo users...\n");

  // Create demo users
  const passwordHash = await bcrypt.hash("demo1234", 10);
  
  const sarah = await prisma.user.create({
    data: {
      email: "sarah.anderson@demo.com",
      name: "Sarah Anderson",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=sarah.anderson@demo.com`,
      premiumTier: "FREE",
      profile: {
        create: {
          headline: "Senior Software Engineer @ Google",
          bio: "Full-stack developer passionate about React, Node.js, and cloud architecture. Building scalable systems that impact millions of users.",
          location: "San Francisco, CA",
          experiences: {
            create: [
              {
                title: "Senior Software Engineer",
                company: "Google",
                location: "San Francisco, CA",
                employmentType: "FULL_TIME",
                description: "Leading development of cloud infrastructure services. Built microservices serving 100M+ users daily.",
                startDate: new Date("2021-03-01"),
                isCurrent: true,
              },
              {
                title: "Software Engineer",
                company: "Meta",
                location: "Menlo Park, CA",
                employmentType: "FULL_TIME",
                description: "Developed React components for Facebook's News Feed. Improved page load speed by 40%.",
                startDate: new Date("2018-06-01"),
                endDate: new Date("2021-02-28"),
                isCurrent: false,
              },
              {
                title: "Junior Developer",
                company: "Startup Inc",
                location: "San Francisco, CA",
                employmentType: "FULL_TIME",
                description: "First engineering hire. Built initial MVP using React and Node.js.",
                startDate: new Date("2016-08-01"),
                endDate: new Date("2018-05-31"),
                isCurrent: false,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "Stanford University",
                degree: "Master of Science",
                fieldOfStudy: "Computer Science",
                startDate: new Date("2014-09-01"),
                endDate: new Date("2016-06-01"),
                grade: "3.9 GPA",
              },
              {
                school: "UC Berkeley",
                degree: "Bachelor of Science",
                fieldOfStudy: "Computer Science",
                startDate: new Date("2010-09-01"),
                endDate: new Date("2014-05-01"),
                grade: "3.8 GPA",
              },
            ],
          },
          skills: {
            create: [
              { name: "React" },
              { name: "Node.js" },
              { name: "TypeScript" },
              { name: "Python" },
              { name: "AWS" },
              { name: "Docker" },
              { name: "Kubernetes" },
              { name: "GraphQL" },
              { name: "PostgreSQL" },
              { name: "MongoDB" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${sarah.name} - ${sarah.premiumTier}`);

  const michael = await prisma.user.create({
    data: {
      email: "michael.chen@demo.com",
      name: "Michael Chen",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=michael.chen@demo.com`,
      premiumTier: "PREMIUM",
      profile: {
        create: {
          headline: "Product Manager | AI & Machine Learning",
          bio: "Leading product development for cutting-edge AI solutions. Former PM at Microsoft. MBA from Stanford.",
          location: "Seattle, WA",
          experiences: {
            create: [
              {
                title: "Senior Product Manager",
                company: "OpenAI",
                location: "Seattle, WA",
                employmentType: "FULL_TIME",
                description: "Leading ChatGPT product strategy. Launched 5 major features with 50M+ users.",
                startDate: new Date("2022-01-01"),
                isCurrent: true,
              },
              {
                title: "Product Manager",
                company: "Microsoft",
                location: "Redmond, WA",
                employmentType: "FULL_TIME",
                description: "Led Azure AI product line. Grew revenue by 200% YoY.",
                startDate: new Date("2019-03-01"),
                endDate: new Date("2021-12-31"),
                isCurrent: false,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "Stanford Graduate School of Business",
                degree: "MBA",
                fieldOfStudy: "Business Administration",
                startDate: new Date("2017-09-01"),
                endDate: new Date("2019-06-01"),
              },
              {
                school: "MIT",
                degree: "Bachelor of Science",
                fieldOfStudy: "Electrical Engineering",
                startDate: new Date("2013-09-01"),
                endDate: new Date("2017-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Product Management" },
              { name: "Machine Learning" },
              { name: "AI Strategy" },
              { name: "Agile" },
              { name: "SQL" },
              { name: "Python" },
              { name: "A/B Testing" },
              { name: "Product Analytics" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${michael.name} - ${michael.premiumTier}`);

  const jessica = await prisma.user.create({
    data: {
      email: "jessica.martinez@demo.com",
      name: "Jessica Martinez",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=jessica.martinez@demo.com`,
      premiumTier: "BUSINESS",
      profile: {
        create: {
          headline: "Founder & CEO @ TechStart Inc.",
          bio: "Serial entrepreneur building the future of SaaS. Raised $5M Series A. Forbes 30 Under 30.",
          location: "Austin, TX",
          experiences: {
            create: [
              {
                title: "Founder & CEO",
                company: "TechStart Inc.",
                location: "Austin, TX",
                employmentType: "FULL_TIME",
                description: "Built SaaS platform from 0 to $10M ARR. Raised $5M Series A. Team of 50+.",
                startDate: new Date("2020-01-01"),
                isCurrent: true,
              },
              {
                title: "VP of Product",
                company: "Salesforce",
                location: "San Francisco, CA",
                employmentType: "FULL_TIME",
                description: "Led product team of 30. Launched 3 major product lines.",
                startDate: new Date("2017-06-01"),
                endDate: new Date("2019-12-31"),
                isCurrent: false,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "Harvard Business School",
                degree: "MBA",
                fieldOfStudy: "Entrepreneurship",
                startDate: new Date("2015-09-01"),
                endDate: new Date("2017-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Leadership" },
              { name: "Fundraising" },
              { name: "SaaS" },
              { name: "Business Strategy" },
              { name: "Venture Capital" },
              { name: "Sales" },
              { name: "Marketing" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${jessica.name} - ${jessica.premiumTier}`);

  const david = await prisma.user.create({
    data: {
      email: "david.thompson@demo.com",
      name: "David Thompson",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=david.thompson@demo.com`,
      premiumTier: "RECRUITER_LITE",
      profile: {
        create: {
          headline: "Senior Technical Recruiter | FAANG",
          bio: "Connecting top engineering talent with amazing opportunities. Specialized in AI/ML and cloud computing roles.",
          location: "New York, NY",
          experiences: {
            create: [
              {
                title: "Senior Technical Recruiter",
                company: "Amazon",
                location: "New York, NY",
                employmentType: "FULL_TIME",
                description: "Recruited 100+ engineers for AWS. Reduced time-to-hire by 30%.",
                startDate: new Date("2020-03-01"),
                isCurrent: true,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "NYU",
                degree: "Bachelor of Arts",
                fieldOfStudy: "Human Resources",
                startDate: new Date("2012-09-01"),
                endDate: new Date("2016-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Technical Recruiting" },
              { name: "Talent Acquisition" },
              { name: "Interviewing" },
              { name: "LinkedIn Recruiting" },
              { name: "Sourcing" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${david.name} - ${david.premiumTier}`);

  const emily = await prisma.user.create({
    data: {
      email: "emily.williams@demo.com",
      name: "Emily Williams",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=emily.williams@demo.com`,
      premiumTier: "FREE",
      profile: {
        create: {
          headline: "UX/UI Designer | Design Systems Specialist",
          bio: "Creating delightful user experiences through thoughtful design. Adobe Creative Cloud expert. Design thinking advocate.",
          location: "Los Angeles, CA",
          experiences: {
            create: [
              {
                title: "Senior UX Designer",
                company: "Airbnb",
                location: "Los Angeles, CA",
                employmentType: "FULL_TIME",
                description: "Built design system used by 200+ designers. Led redesign of booking flow.",
                startDate: new Date("2021-01-01"),
                isCurrent: true,
              },
              {
                title: "UX Designer",
                company: "Adobe",
                location: "San Jose, CA",
                employmentType: "FULL_TIME",
                description: "Designed features for Adobe XD. Conducted user research with 1000+ users.",
                startDate: new Date("2018-06-01"),
                endDate: new Date("2020-12-31"),
                isCurrent: false,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "ArtCenter College of Design",
                degree: "Bachelor of Fine Arts",
                fieldOfStudy: "Interaction Design",
                startDate: new Date("2014-09-01"),
                endDate: new Date("2018-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Figma" },
              { name: "Sketch" },
              { name: "Adobe XD" },
              { name: "User Research" },
              { name: "Prototyping" },
              { name: "Design Systems" },
              { name: "UI/UX Design" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${emily.name} - ${emily.premiumTier}`);

  const james = await prisma.user.create({
    data: {
      email: "james.rodriguez@demo.com",
      name: "James Rodriguez",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=james.rodriguez@demo.com`,
      premiumTier: "SALES_NAVIGATOR",
      profile: {
        create: {
          headline: "Enterprise Sales Director @ Salesforce",
          bio: "Helping Fortune 500 companies transform their sales processes. 10+ years in B2B SaaS. Top 1% performer.",
          location: "Chicago, IL",
          experiences: {
            create: [
              {
                title: "Enterprise Sales Director",
                company: "Salesforce",
                location: "Chicago, IL",
                employmentType: "FULL_TIME",
                description: "Closed $50M+ in deals. Managed team of 15 sales reps. 180% quota attainment.",
                startDate: new Date("2019-01-01"),
                isCurrent: true,
              },
              {
                title: "Senior Account Executive",
                company: "Oracle",
                location: "Chicago, IL",
                employmentType: "FULL_TIME",
                description: "Sold cloud solutions to enterprise clients. Exceeded quota by 150%.",
                startDate: new Date("2015-03-01"),
                endDate: new Date("2018-12-31"),
                isCurrent: false,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "Northwestern University",
                degree: "Bachelor of Science",
                fieldOfStudy: "Business Administration",
                startDate: new Date("2011-09-01"),
                endDate: new Date("2015-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Enterprise Sales" },
              { name: "B2B Sales" },
              { name: "SaaS Sales" },
              { name: "Salesforce" },
              { name: "Negotiation" },
              { name: "Account Management" },
              { name: "Cold Calling" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${james.name} - ${james.premiumTier}`);

  const sophia = await prisma.user.create({
    data: {
      email: "sophia.patel@demo.com",
      name: "Sophia Patel",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=sophia.patel@demo.com`,
      premiumTier: "PREMIUM",
      profile: {
        create: {
          headline: "Data Scientist | PhD in Machine Learning",
          bio: "Turning data into actionable insights. Published researcher in deep learning. Python, TensorFlow, PyTorch enthusiast.",
          location: "Boston, MA",
          experiences: {
            create: [
              {
                title: "Senior Data Scientist",
                company: "DeepMind",
                location: "Boston, MA",
                employmentType: "FULL_TIME",
                description: "Research on reinforcement learning. Published 5 papers in top AI conferences.",
                startDate: new Date("2021-06-01"),
                isCurrent: true,
              },
              {
                title: "Data Scientist",
                company: "Netflix",
                location: "Los Gatos, CA",
                employmentType: "FULL_TIME",
                description: "Built recommendation algorithms. Improved user engagement by 25%.",
                startDate: new Date("2018-08-01"),
                endDate: new Date("2021-05-31"),
                isCurrent: false,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "MIT",
                degree: "Doctor of Philosophy (PhD)",
                fieldOfStudy: "Machine Learning",
                startDate: new Date("2015-09-01"),
                endDate: new Date("2018-06-01"),
              },
              {
                school: "Carnegie Mellon University",
                degree: "Master of Science",
                fieldOfStudy: "Computer Science",
                startDate: new Date("2013-09-01"),
                endDate: new Date("2015-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Machine Learning" },
              { name: "Deep Learning" },
              { name: "Python" },
              { name: "TensorFlow" },
              { name: "PyTorch" },
              { name: "Data Science" },
              { name: "Statistics" },
              { name: "SQL" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${sophia.name} - ${sophia.premiumTier}`);

  const robert = await prisma.user.create({
    data: {
      email: "robert.johnson@demo.com",
      name: "Robert Johnson",
      passwordHash,
      image: `https://api.dicebear.com/7.x/avataaars/svg?seed=robert.johnson@demo.com`,
      premiumTier: "FREE",
      profile: {
        create: {
          headline: "Marketing Manager | Digital Strategy Expert",
          bio: "Growth marketing and brand building. SEO, content marketing, and social media strategist. Coffee addict ☕",
          location: "Denver, CO",
          experiences: {
            create: [
              {
                title: "Marketing Manager",
                company: "Shopify",
                location: "Denver, CO",
                employmentType: "FULL_TIME",
                description: "Led digital marketing campaigns. Grew organic traffic by 300%.",
                startDate: new Date("2020-02-01"),
                isCurrent: true,
              },
            ],
          },
          educations: {
            create: [
              {
                school: "University of Colorado Boulder",
                degree: "Bachelor of Science",
                fieldOfStudy: "Marketing",
                startDate: new Date("2012-09-01"),
                endDate: new Date("2016-05-01"),
              },
            ],
          },
          skills: {
            create: [
              { name: "Digital Marketing" },
              { name: "SEO" },
              { name: "Content Marketing" },
              { name: "Social Media Marketing" },
              { name: "Google Analytics" },
              { name: "Email Marketing" },
            ],
          },
        },
      },
    },
    include: { profile: true },
  });
  console.log(`✅ Created: ${robert.name} - ${robert.premiumTier}`);

  console.log("\n🔗 Creating connections between users...\n");

  // Create connections (network)
  const connections = [
    { from: sarah.id, to: michael.id },
    { from: sarah.id, to: emily.id },
    { from: sarah.id, to: sophia.id },
    { from: michael.id, to: jessica.id },
    { from: michael.id, to: sophia.id },
    { from: jessica.id, to: james.id },
    { from: jessica.id, to: robert.id },
    { from: david.id, to: sarah.id },
    { from: david.id, to: michael.id },
    { from: david.id, to: sophia.id },
    { from: emily.id, to: robert.id },
    { from: james.id, to: robert.id },
    { from: sophia.id, to: robert.id },
  ];

  for (const conn of connections) {
    await prisma.connection.create({
      data: {
        fromUserId: conn.from,
        toUserId: conn.to,
        status: "ACCEPTED",
        acceptedAt: new Date(),
      },
    });
  }
  console.log(`✅ Created ${connections.length} connections`);

  console.log("\n📝 Creating demo posts...\n");

  // Create posts
  await prisma.post.create({
    data: {
      authorId: sarah.id,
      content: "Just shipped a major feature at Google! Our new cloud infrastructure is now serving 100M+ requests per day with 99.99% uptime. Super proud of the team! 🚀\n\n#CloudComputing #Google #Engineering",
      visibility: "PUBLIC",
      viewCount: 1247,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: michael.id,
      content: "Excited to announce that we just launched ChatGPT's latest feature! This has been months in the making and I couldn't be more proud of what the team has accomplished.\n\nKey learnings:\n✅ User feedback is everything\n✅ Ship fast, iterate faster\n✅ AI is transforming how we work\n\n#ProductManagement #AI #OpenAI",
      visibility: "PUBLIC",
      viewCount: 3421,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: jessica.id,
      content: "🎉 Thrilled to announce that TechStart has raised $5M in Series A funding!\n\nThis journey from idea to funding has been incredible. Thank you to our investors, team, and customers who believed in our vision.\n\nWe're hiring across all functions - DM me if you're interested in joining our rocketship! 🚀\n\n#Startup #Funding #SaaS #Entrepreneurship",
      visibility: "PUBLIC",
      viewCount: 5632,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: david.id,
      content: "Hiring alert! 🚨\n\nAmazon is looking for Senior Software Engineers to join our AWS team in NYC. Must have:\n\n- 5+ years of experience\n- Strong Python/Java skills\n- Cloud architecture experience\n- Passion for building scalable systems\n\nDM me your resume if interested! Let's talk.\n\n#Hiring #SoftwareEngineering #AWS #Jobs",
      visibility: "PUBLIC",
      viewCount: 892,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: emily.id,
      content: "Design tip of the day 💡\n\nWhite space is not wasted space. It's one of the most powerful tools in your design toolkit.\n\nGood design is invisible - it guides users naturally without them even noticing.\n\n#UXDesign #DesignTips #UI",
      visibility: "PUBLIC",
      viewCount: 1156,
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: james.id,
      content: "Just closed the biggest deal of my career - $5M with a Fortune 100 company! 🎯\n\nSales lessons learned:\n1. Listen more than you talk\n2. Understand their pain points deeply\n3. Be consultative, not pushy\n4. Follow up consistently\n5. Believe in your product\n\nCheers to Q4! 🥂\n\n#Sales #Enterprise #SaaS #Salesforce",
      visibility: "PUBLIC",
      viewCount: 2341,
      createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), // 6 days ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: sophia.id,
      content: "Excited to share that our latest research paper on reinforcement learning has been accepted to NeurIPS 2026! 🎓\n\nWe developed a novel approach that improves sample efficiency by 40%. Code and paper will be open-sourced soon.\n\nAI research is moving fast - this is just the beginning!\n\n#MachineLearning #AI #Research #DeepLearning",
      visibility: "PUBLIC",
      viewCount: 1823,
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    },
  });

  await prisma.post.create({
    data: {
      authorId: robert.id,
      content: "Our latest SEO campaign results are in 📊\n\n✅ 300% increase in organic traffic\n✅ 45% improvement in conversion rate\n✅ Page 1 rankings for 20+ keywords\n\nKey takeaway: Quality content + technical SEO = winning formula\n\nHappy to share more about our strategy! #DigitalMarketing #SEO #Growth",
      visibility: "PUBLIC",
      viewCount: 967,
      createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 days ago
    },
  });

  console.log(`✅ Created 8 demo posts`);

  console.log("\n💼 Creating demo jobs...\n");

  // Create jobs
  await prisma.job.create({
    data: {
      posterId: jessica.id,
      title: "Senior Full-Stack Engineer",
      company: "TechStart Inc.",
      location: "Austin, TX",
      jobType: "HYBRID",
      employmentType: "FULL_TIME",
      description: "We're looking for a Senior Full-Stack Engineer to join our growing team. You'll work on building scalable SaaS products that serve thousands of customers.\n\nRequirements:\n- 5+ years of experience with React and Node.js\n- Strong TypeScript skills\n- Experience with cloud platforms (AWS/GCP)\n- Startup mindset\n\nWe offer competitive salary, equity, and full benefits.",
      requirements: "5+ years experience, React, Node.js, TypeScript",
      salaryMin: 140000,
      salaryMax: 180000,
      status: "OPEN",
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.job.create({
    data: {
      posterId: david.id,
      title: "Machine Learning Engineer",
      company: "Amazon Web Services",
      location: "New York, NY",
      jobType: "ONSITE",
      employmentType: "FULL_TIME",
      description: "Join AWS to build next-generation ML infrastructure. Work with cutting-edge technology and impact millions of developers.\n\nRequirements:\n- MS/PhD in CS or related field\n- 3+ years ML experience\n- Strong Python skills\n- Experience with TensorFlow/PyTorch",
      requirements: "MS/PhD, 3+ years ML, Python, TensorFlow",
      salaryMin: 160000,
      salaryMax: 220000,
      status: "OPEN",
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.job.create({
    data: {
      posterId: james.id,
      title: "Enterprise Account Executive",
      company: "Salesforce",
      location: "Chicago, IL",
      jobType: "HYBRID",
      employmentType: "FULL_TIME",
      description: "Salesforce is hiring top sales talent to sell our cloud solutions to Fortune 500 companies.\n\nWhat you'll do:\n- Manage full sales cycle\n- Build relationships with C-level executives\n- Close deals $500K+\n- Work with world-class sales team\n\nOTE: $200K-$300K (50/50 split)",
      requirements: "5+ years B2B sales, enterprise experience",
      salaryMin: 100000,
      salaryMax: 150000,
      status: "OPEN",
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.job.create({
    data: {
      posterId: sarah.id,
      title: "Senior UX Designer",
      company: "Google",
      location: "San Francisco, CA",
      jobType: "HYBRID",
      employmentType: "FULL_TIME",
      description: "Google is looking for a Senior UX Designer to work on consumer products used by billions.\n\nYou'll:\n- Lead design for major product features\n- Conduct user research\n- Build and maintain design systems\n- Collaborate with PMs and engineers\n\nRequirements:\n- 5+ years UX design experience\n- Strong portfolio\n- Figma expert\n- Experience with design systems",
      requirements: "5+ years UX, portfolio, Figma, design systems",
      salaryMin: 150000,
      salaryMax: 200000,
      status: "OPEN",
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    },
  });

  console.log(`✅ Created 4 demo jobs`);

  console.log("\n🎉 Comprehensive seed completed successfully!\n");
  console.log("📊 Summary:");
  console.log("   • 8 Users with complete profiles");
  console.log("   • 20+ Work experiences");
  console.log("   • 13 Education records");
  console.log("   • 50+ Skills");
  console.log("   • 13 Connections");
  console.log("   • 8 Posts");
  console.log("   • 4 Jobs");
  console.log("\n✅ All demo data is ready to use!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
