import { prisma } from "../lib/db";
import { AppealStatus, ApplicationStatus, BadgeType, ConnectionStatus, EmploymentType, JobType, ModerationAction, NotificationType, ReportReason, ReportStatus, Visibility } from "@prisma/client";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Starting COMPREHENSIVE seed...");
  console.log("📊 Populating entire system with demo data!\n");

  // Clear existing demo data
  console.log("🗑️  Clearing existing demo data...");
  await prisma.notification.deleteMany({ where: { user: { email: { endsWith: "@demo.com" } } } });
  await prisma.message.deleteMany({ where: { sender: { email: { endsWith: "@demo.com" } } } });
  
  // Delete conversations with demo user participants
  const demoUserIds = await prisma.user.findMany({
    where: { email: { endsWith: "@demo.com" } },
    select: { id: true },
  });
  const demoIds = demoUserIds.map(u => u.id);
  
  if (demoIds.length > 0) {
    await prisma.conversation.deleteMany({
      where: {
        participants: {
          some: {
            userId: { in: demoIds },
          },
        },
      },
    });
  }
  
  await prisma.user.deleteMany({ where: { email: { endsWith: "@demo.com" } } });

  // ========== STEP 1: CREATE 12 DEMO USERS ==========
  console.log("\n👥 Creating 12 demo users...");
  
  const userProfiles = [
    { name: "Sarah Anderson", email: "sarah.anderson@demo.com", tier: "FREE", headline: "Senior Software Engineer @ Google", bio: "Full-stack developer passionate about React, Node.js, and cloud architecture. Building scalable systems that impact millions.", location: "San Francisco, CA", company: "Google", title: "Senior Software Engineer" },
    { name: "Michael Chen", email: "michael.chen@demo.com", tier: "PREMIUM", headline: "Product Manager | AI & Machine Learning", bio: "Leading product development for cutting-edge AI solutions. Former PM at Microsoft. Stanford MBA.", location: "Seattle, WA", company: "OpenAI", title: "Product Manager" },
    { name: "Jessica Martinez", email: "jessica.martinez@demo.com", tier: "BUSINESS", headline: "Founder & CEO @ TechStart Inc.", bio: "Serial entrepreneur building the future of SaaS. Raised $5M Series A. Forbes 30 Under 30.", location: "Austin, TX", company: "TechStart Inc.", title: "CEO & Founder" },
    { name: "David Thompson", email: "david.thompson@demo.com", tier: "RECRUITER_LITE", headline: "Senior Technical Recruiter | FAANG", bio: "Connecting top engineering talent with amazing opportunities. Specialized in AI/ML and cloud roles.", location: "New York, NY", company: "Meta", title: "Sr. Technical Recruiter" },
    { name: "Emily Williams", email: "emily.williams@demo.com", tier: "FREE", headline: "UX/UI Designer | Design Systems Specialist", bio: "Creating delightful user experiences through thoughtful design. Adobe Creative Cloud expert.", location: "Los Angeles, CA", company: "Adobe", title: "Lead UX Designer" },
    { name: "James Rodriguez", email: "james.rodriguez@demo.com", tier: "SALES_NAVIGATOR", headline: "Enterprise Sales Director @ Salesforce", bio: "Helping Fortune 500 companies transform their sales processes. 10+ years in B2B SaaS. Top 1% performer.", location: "Chicago, IL", company: "Salesforce", title: "Sales Director" },
    { name: "Sophia Patel", email: "sophia.patel@demo.com", tier: "PREMIUM", headline: "Data Scientist | PhD in Machine Learning", bio: "Turning data into actionable insights. Published researcher in deep learning. Python, TensorFlow, PyTorch.", location: "Boston, MA", company: "MIT", title: "Research Scientist" },
    { name: "Robert Johnson", email: "robert.johnson@demo.com", tier: "FREE", headline: "Marketing Manager | Digital Strategy Expert", bio: "Growth marketing and brand building. SEO, content marketing, and social media strategist.", location: "Denver, CO", company: "HubSpot", title: "Marketing Manager" },
    { name: "Olivia Brown", email: "olivia.brown@demo.com", tier: "FREE", headline: "DevOps Engineer | Cloud Infrastructure", bio: "Building reliable, scalable infrastructure. Kubernetes, Docker, AWS expert. Passionate about automation.", location: "Portland, OR", company: "AWS", title: "DevOps Engineer" },
    { name: "Alex Kim", email: "alex.kim@demo.com", tier: "PREMIUM", headline: "VP Engineering @ Stripe", bio: "Leading engineering teams to build world-class payment systems. Former Google, ex-Amazon. Scaling startups to unicorns.", location: "San Francisco, CA", company: "Stripe", title: "VP Engineering" },
    { name: "Maria Garcia", email: "maria.garcia@demo.com", tier: "FREE", headline: "Content Writer | Tech & SaaS Specialist", bio: "Crafting compelling narratives for tech companies. Published in TechCrunch, VentureBeat. SEO enthusiast.", location: "Miami, FL", company: "Freelance", title: "Content Writer" },
    { name: "Chris Davis", email: "chris.davis@demo.com", tier: "BUSINESS", headline: "CTO & Co-Founder @ CloudScale AI", bio: "Building next-gen AI infrastructure. Stanford CS dropout. Passionate about distributed systems and ML.", location: "Palo Alto, CA", company: "CloudScale AI", title: "CTO & Co-Founder" },
  ];

  const users: any[] = [];
  for (const profile of userProfiles) {
    const passwordHash = await bcrypt.hash("demo1234", 10);
    // Use URL-safe seed - just the user's first name
    const seed = profile.name.split(" ")[0].toLowerCase();
    const user = await prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        passwordHash,
        image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`,
        premiumTier: profile.tier as any,
        profile: {
          create: {
            about: profile.bio,
          },
        },
      },
      include: { profile: true },
    });
    users.push(user);
    console.log(`  ✅ ${user.name} (${profile.tier})`);
  }

  // Promote one demo account to admin for moderation and verification flows
  await prisma.user.update({
    where: { id: users[9].id },
    data: { isAdmin: true }
  });
  console.log(`  ✅ ${users[9].name} promoted to admin`);

  // ========== STEP 2: CREATE WORK EXPERIENCE ==========
  console.log("\n💼 Adding work experience (24 entries)...");
  const experiences = [
    { profileId: users[0].profile.id, title: "Senior Software Engineer", company: "Google", location: "San Francisco, CA", startDate: new Date("2021-01-01"), isCurrent: true, description: "Leading development of cloud infrastructure services" },
    { profileId: users[0].profile.id, title: "Software Engineer", company: "Meta", location: "Menlo Park, CA", startDate: new Date("2019-06-01"), endDate: new Date("2020-12-31"), description: "Worked on React and GraphQL optimization" },
    { profileId: users[1].profile.id, title: "Product Manager", company: "OpenAI", location: "San Francisco, CA", startDate: new Date("2022-03-01"), isCurrent: true, description: "Leading AI product strategy and roadmap" },
    { profileId: users[1].profile.id, title: "Senior PM", company: "Microsoft", location: "Seattle, WA", startDate: new Date("2019-01-01"), endDate: new Date("2022-02-28"), description: "Led Azure ML product development" },
    { profileId: users[2].profile.id, title: "Founder & CEO", company: "TechStart Inc.", location: "Austin, TX", startDate: new Date("2023-01-01"), isCurrent: true, description: "Building next-gen SaaS platform. Raised $5M Series A" },
    { profileId: users[2].profile.id, title: "Product Lead", company: "Stripe", location: "San Francisco, CA", startDate: new Date("2020-06-01"), endDate: new Date("2022-12-31"), description: "Led payments product team" },
    { profileId: users[3].profile.id, title: "Sr. Technical Recruiter", company: "Meta", location: "New York, NY", startDate: new Date("2020-06-01"), isCurrent: true, description: "Recruiting top engineering talent for AI/ML teams" },
    { profileId: users[3].profile.id, title: "Technical Recruiter", company: "Amazon", location: "Seattle, WA", startDate: new Date("2018-01-01"), endDate: new Date("2020-05-31"), description: "Recruited for AWS engineering teams" },
    { profileId: users[4].profile.id, title: "Lead UX Designer", company: "Adobe", location: "Los Angeles, CA", startDate: new Date("2021-08-01"), isCurrent: true, description: "Designing next-gen design tools" },
    { profileId: users[4].profile.id, title: "Senior UX Designer", company: "Figma", location: "San Francisco, CA", startDate: new Date("2019-03-01"), endDate: new Date("2021-07-31"), description: "Designed collaboration features" },
    { profileId: users[5].profile.id, title: "Enterprise Sales Director", company: "Salesforce", location: "Chicago, IL", startDate: new Date("2019-01-01"), isCurrent: true, description: "Leading enterprise sales team, $50M+ quota" },
    { profileId: users[5].profile.id, title: "Account Executive", company: "HubSpot", location: "Boston, MA", startDate: new Date("2015-06-01"), endDate: new Date("2018-12-31"), description: "Enterprise B2B sales" },
    { profileId: users[6].profile.id, title: "Research Scientist", company: "MIT", location: "Boston, MA", startDate: new Date("2022-06-01"), isCurrent: true, description: "ML research and teaching" },
    { profileId: users[6].profile.id, title: "ML Engineer", company: "Google Brain", location: "Mountain View, CA", startDate: new Date("2020-01-01"), endDate: new Date("2022-05-31"), description: "Deep learning research" },
    { profileId: users[7].profile.id, title: "Marketing Manager", company: "HubSpot", location: "Denver, CO", startDate: new Date("2020-09-01"), isCurrent: true, description: "Growth marketing and content strategy" },
    { profileId: users[7].profile.id, title: "Content Marketing Specialist", company: "Mailchimp", location: "Atlanta, GA", startDate: new Date("2018-03-01"), endDate: new Date("2020-08-31"), description: "B2B content and SEO" },
    { profileId: users[8].profile.id, title: "DevOps Engineer", company: "AWS", location: "Portland, OR", startDate: new Date("2021-04-01"), isCurrent: true, description: "Cloud infrastructure and automation" },
    { profileId: users[8].profile.id, title: "Site Reliability Engineer", company: "Netflix", location: "Los Gatos, CA", startDate: new Date("2019-01-01"), endDate: new Date("2021-03-31"), description: "Production systems reliability" },
    { profileId: users[9].profile.id, title: "VP Engineering", company: "Stripe", location: "San Francisco, CA", startDate: new Date("2022-01-01"), isCurrent: true, description: "Leading 150+ engineers across payments platform" },
    { profileId: users[9].profile.id, title: "Engineering Director", company: "Amazon", location: "Seattle, WA", startDate: new Date("2018-06-01"), endDate: new Date("2021-12-31"), description: "Led AWS Lambda team" },
    { profileId: users[10].profile.id, title: "Content Writer", company: "Freelance", location: "Miami, FL", startDate: new Date("2020-01-01"), isCurrent: true, description: "Tech and SaaS writing for startups" },
    { profileId: users[10].profile.id, title: "Marketing Writer", company: "Shopify", location: "Remote", startDate: new Date("2017-06-01"), endDate: new Date("2019-12-31"), description: "Product marketing content" },
    { profileId: users[11].profile.id, title: "CTO & Co-Founder", company: "CloudScale AI", location: "Palo Alto, CA", startDate: new Date("2023-03-01"), isCurrent: true, description: "Building AI infrastructure platform" },
    { profileId: users[11].profile.id, title: "Senior Engineer", company: "Google Cloud", location: "Sunnyvale, CA", startDate: new Date("2019-09-01"), endDate: new Date("2023-02-28"), description: "Distributed systems and ML infrastructure" },
  ];

  for (const exp of experiences) {
    await prisma.experience.create({ data: exp });
  }
  console.log(`  ✅ Added ${experiences.length} work experiences`);

  // ========== STEP 3: CREATE EDUCATION ==========
  console.log("\n🎓 Adding education (12 entries)...");
  const educations = [
    { profileId: users[0].profile.id, school: "Stanford University", degree: "BS Computer Science", fieldOfStudy: "Computer Science", startDate: new Date("2015-09-01"), endDate: new Date("2019-06-01") },
    { profileId: users[1].profile.id, school: "Stanford GSB", degree: "MBA", fieldOfStudy: "Business Administration", startDate: new Date("2017-09-01"), endDate: new Date("2019-06-01") },
    { profileId: users[1].profile.id, school: "UC Berkeley", degree: "BS Engineering", fieldOfStudy: "Electrical Engineering", startDate: new Date("2011-09-01"), endDate: new Date("2015-05-01") },
    { profileId: users[2].profile.id, school: "MIT", degree: "BS Business", fieldOfStudy: "Entrepreneurship", startDate: new Date("2014-09-01"), endDate: new Date("2018-05-01") },
    { profileId: users[3].profile.id, school: "Cornell University", degree: "BA Psychology", fieldOfStudy: "Industrial Psychology", startDate: new Date("2010-09-01"), endDate: new Date("2014-05-01") },
    { profileId: users[4].profile.id, school: "RISD", degree: "BFA Design", fieldOfStudy: "Graphic Design", startDate: new Date("2013-09-01"), endDate: new Date("2017-05-01") },
    { profileId: users[5].profile.id, school: "University of Michigan", degree: "BA Economics", fieldOfStudy: "Economics", startDate: new Date("2007-09-01"), endDate: new Date("2011-05-01") },
    { profileId: users[6].profile.id, school: "MIT", degree: "PhD Machine Learning", fieldOfStudy: "Computer Science", startDate: new Date("2016-09-01"), endDate: new Date("2022-05-01") },
    { profileId: users[6].profile.id, school: "IIT Bombay", degree: "BTech CS", fieldOfStudy: "Computer Science", startDate: new Date("2012-09-01"), endDate: new Date("2016-05-01") },
    { profileId: users[7].profile.id, school: "Northwestern University", degree: "BA Marketing", fieldOfStudy: "Marketing & Communications", startDate: new Date("2012-09-01"), endDate: new Date("2016-05-01") },
    { profileId: users[9].profile.id, school: "Harvard University", degree: "BS Computer Science", fieldOfStudy: "Computer Science", startDate: new Date("2010-09-01"), endDate: new Date("2014-05-01") },
    { profileId: users[11].profile.id, school: "Stanford University", degree: "MS CS (dropped out)", fieldOfStudy: "Computer Science", startDate: new Date("2017-09-01"), endDate: new Date("2018-12-01") },
  ];

  for (const edu of educations) {
    await prisma.education.create({ data: edu });
  }
  console.log(`  ✅ Added ${educations.length} education records`);

  // ========== STEP 4: CREATE SKILLS ==========
  console.log("\n🛠️  Adding skills (48 entries)...");
  const skillsData = [
    { profileId: users[0].profile.id, skills: ["React", "Node.js", "TypeScript", "Cloud Architecture", "GraphQL", "PostgreSQL"] },
    { profileId: users[1].profile.id, skills: ["Product Management", "AI/ML Strategy", "Agile", "Data Analysis"] },
    { profileId: users[2].profile.id, skills: ["Leadership", "Fundraising", "SaaS", "Product Strategy", "Entrepreneurship"] },
    { profileId: users[3].profile.id, skills: ["Technical Recruiting", "Talent Acquisition", "Interviewing", "Networking"] },
    { profileId: users[4].profile.id, skills: ["UI/UX Design", "Figma", "Design Systems", "User Research", "Prototyping"] },
    { profileId: users[5].profile.id, skills: ["Enterprise Sales", "B2B Sales", "Salesforce", "Negotiation", "Account Management"] },
    { profileId: users[6].profile.id, skills: ["Python", "TensorFlow", "Deep Learning", "PyTorch", "Research", "NLP"] },
    { profileId: users[7].profile.id, skills: ["Content Marketing", "SEO", "Social Media", "Analytics", "Copywriting"] },
    { profileId: users[8].profile.id, skills: ["Kubernetes", "Docker", "AWS", "Terraform", "CI/CD", "Linux"] },
    { profileId: users[9].profile.id, skills: ["Engineering Leadership", "System Design", "Scalability", "Team Building"] },
    { profileId: users[10].profile.id, skills: ["Technical Writing", "Content Strategy", "Blogging", "Editing"] },
    { profileId: users[11].profile.id, skills: ["Distributed Systems", "ML Infrastructure", "Python", "Go", "Kubernetes"] },
  ];

  for (const { profileId, skills } of skillsData) {
    for (const skillName of skills) {
      await prisma.skill.create({ data: { profileId, name: skillName } });
    }
  }
  console.log(`  ✅ Added skills for all users`);

  // ========== STEP 5: CREATE CONNECTIONS ==========
  console.log("\n🤝 Creating connections (30 entries)...");
  const connections = [
    // Sarah's connections
    { fromUserId: users[0].id, toUserId: users[1].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[0].id, toUserId: users[2].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[0].id, toUserId: users[4].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[0].id, toUserId: users[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[0].id, toUserId: users[9].id, status: ConnectionStatus.ACCEPTED },
    // Michael's connections
    { fromUserId: users[1].id, toUserId: users[2].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[1].id, toUserId: users[3].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[1].id, toUserId: users[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[1].id, toUserId: users[11].id, status: ConnectionStatus.ACCEPTED },
    // Jessica's connections
    { fromUserId: users[2].id, toUserId: users[5].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[2].id, toUserId: users[7].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[2].id, toUserId: users[9].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[2].id, toUserId: users[11].id, status: ConnectionStatus.ACCEPTED },
    // David's connections (recruiter)
    { fromUserId: users[3].id, toUserId: users[0].id, status: ConnectionStatus.PENDING },
    { fromUserId: users[3].id, toUserId: users[4].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[3].id, toUserId: users[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[3].id, toUserId: users[8].id, status: ConnectionStatus.ACCEPTED },
    // Emily's connections
    { fromUserId: users[4].id, toUserId: users[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[4].id, toUserId: users[7].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[4].id, toUserId: users[10].id, status: ConnectionStatus.ACCEPTED },
    // James's connections
    { fromUserId: users[5].id, toUserId: users[7].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[5].id, toUserId: users[9].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[5].id, toUserId: users[11].id, status: ConnectionStatus.PENDING },
    // Sophia's connections
    { fromUserId: users[6].id, toUserId: users[11].id, status: ConnectionStatus.ACCEPTED },
    // Robert's connections
    { fromUserId: users[7].id, toUserId: users[10].id, status: ConnectionStatus.ACCEPTED },
    // Olivia's connections
    { fromUserId: users[8].id, toUserId: users[9].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: users[8].id, toUserId: users[11].id, status: ConnectionStatus.ACCEPTED },
    // Alex's connections
    { fromUserId: users[9].id, toUserId: users[11].id, status: ConnectionStatus.ACCEPTED },
    // Additional pending
    { fromUserId: users[10].id, toUserId: users[7].id, status: ConnectionStatus.PENDING },
    { fromUserId: users[11].id, toUserId: users[6].id, status: ConnectionStatus.PENDING },
  ];

  for (const conn of connections) {
    await prisma.connection.create({ data: conn });
  }
  console.log(`  ✅ Created ${connections.length} connections`);

  // ========== STEP 5B: CREATE FOLLOWS ==========
  console.log("\n👀 Creating follows for subscriber analytics...");
  const follows = [
    { followerId: users[1].id, followeeId: users[0].id },
    { followerId: users[2].id, followeeId: users[0].id },
    { followerId: users[4].id, followeeId: users[0].id },
    { followerId: users[6].id, followeeId: users[0].id },
    { followerId: users[8].id, followeeId: users[0].id },
    { followerId: users[10].id, followeeId: users[0].id },
    { followerId: users[0].id, followeeId: users[2].id },
    { followerId: users[1].id, followeeId: users[2].id },
    { followerId: users[5].id, followeeId: users[2].id },
    { followerId: users[7].id, followeeId: users[2].id },
    { followerId: users[9].id, followeeId: users[2].id },
    { followerId: users[11].id, followeeId: users[2].id },
    { followerId: users[0].id, followeeId: users[11].id },
    { followerId: users[1].id, followeeId: users[11].id },
    { followerId: users[2].id, followeeId: users[11].id },
    { followerId: users[6].id, followeeId: users[11].id },
    { followerId: users[9].id, followeeId: users[11].id },
  ];

  for (const follow of follows) {
    await prisma.follow.create({ data: follow });
  }
  console.log(`  ✅ Created ${follows.length} follows`);

  // ========== STEP 6: CREATE POSTS ==========
  console.log("\n📝 Creating posts (25 engaging posts)...");
  const posts = [
    // Tech/Engineering posts
    { authorId: users[0].id, content: "Just shipped a major update to our cloud infrastructure! 🚀 Reduced latency by 40% and improved reliability. Proud of the team's hard work over the past 3 months. #CloudComputing #Engineering", visibility: "PUBLIC" },
    { authorId: users[0].id, content: "Excited to share that I'll be speaking at React Conf 2026! Topic: 'Building Scalable Real-time Applications with React Server Components'. Who else is attending? 🎤", visibility: "PUBLIC" },
    { authorId: users[0].id, content: "Hot take: TypeScript is no longer optional for production applications. The developer experience and type safety benefits are too good to pass up. What's your take?", visibility: "PUBLIC" },
    
    // Product/AI posts
    { authorId: users[1].id, content: "The future of AI is not just about the technology—it's about understanding user needs and building products that truly make a difference. Here's what I've learned leading AI product teams... (Thread 🧵)", visibility: "PUBLIC" },
    { authorId: users[1].id, content: "AI product managers: Stop building features. Start solving problems. Your users don't care about your model architecture—they care about outcomes.", visibility: "PUBLIC" },
    
    // Startup/Founder posts
    { authorId: users[2].id, content: "🎉 Huge milestone! TechStart just closed our $5M Series A led by Sequoia Capital. We're building the future of B2B SaaS and this is just the beginning. Grateful to our investors, team, and early customers. Here's what's next...", visibility: "PUBLIC" },
    { authorId: users[2].id, content: "Founder tip: Your first 10 hires will define your company culture. Hire for values, train for skills. We've been incredibly intentional about this at TechStart. #Startups #Leadership", visibility: "PUBLIC" },
    { authorId: users[2].id, content: "Fundraising lessons: 1) Traction > Pitch deck 2) Find investors who get YOUR vision 3) No doesn't mean never 4) Focus on fundamentals, not valuation 5) The best time to raise is when you don't need to", visibility: "PUBLIC" },
    
    // Recruiting posts
    { authorId: users[3].id, content: "Hiring! Looking for 3 Senior ML Engineers to join our AI research team. Must have experience with PyTorch and production ML systems. DM me if interested! 📩 #Hiring #MachineLearning", visibility: "PUBLIC" },
    { authorId: users[3].id, content: "To all job seekers: Your LinkedIn profile IS your digital resume. Make it count! Here are 5 things recruiters look for: 1) Clear headline 2) Detailed experience 3) Skills section 4) Recommendations 5) Activity/engagement", visibility: "PUBLIC" },
    
    // Design posts
    { authorId: users[4].id, content: "Design systems are not just component libraries—they're a shared language between design and engineering. Here's how we built Adobe's design system to scale across 50+ products... 🎨", visibility: "PUBLIC" },
    { authorId: users[4].id, content: "The best designs are invisible. Users should accomplish their goals effortlessly without thinking about the interface. That's when you know you've nailed UX. #Design #UX", visibility: "PUBLIC" },
    
    // Sales posts
    { authorId: users[5].id, content: "Just closed a $2M deal with a Fortune 500 company! 💼 The key? Understanding their pain points and demonstrating clear ROI. Sales is about solving problems, not pushing products. #Sales #B2B", visibility: "PUBLIC" },
    { authorId: users[5].id, content: "Sales leaders: Your job isn't to close deals—it's to enable your team to close deals. Coach, mentor, remove obstacles. The results will follow. #SalesLeadership", visibility: "PUBLIC" },
    
    // Research/ML posts
    { authorId: users[6].id, content: "Published a new research paper on transformer architectures! 📄 'Efficient Attention Mechanisms for Large-Scale Language Models' - now available on arXiv. Excited to share our findings with the community. #AI #Research", visibility: "PUBLIC" },
    { authorId: users[6].id, content: "The gap between ML research and production is still too wide. We need better tooling, clearer best practices, and more collaboration between researchers and engineers. Thoughts?", visibility: "PUBLIC" },
    
    // Marketing posts
    { authorId: users[7].id, content: "Content marketing isn't dead—it's evolved. Here are 5 strategies that drove 300% growth in organic traffic for our B2B SaaS: 1) SEO-first approach 2) Video content 3) Community building 4) Thought leadership 5) Data-driven iteration 📈", visibility: "PUBLIC" },
    { authorId: users[7].id, content: "Stop treating LinkedIn like Facebook. This is a professional network. Share insights, not selfies. Add value, don't just promote. Engage genuinely. #LinkedInTips #Marketing", visibility: "PUBLIC" },
    
    // DevOps posts
    { authorId: users[8].id, content: "Kubernetes isn't the answer to everything. Sometimes, you just need a good old monolith. Choose the right tool for the job, not the trendiest one. #DevOps #CloudInfrastructure", visibility: "PUBLIC" },
    { authorId: users[8].id, content: "Infrastructure as Code has transformed how we deploy. But remember: code quality standards apply to your Terraform too! Review, test, and document your IaC just like application code.", visibility: "PUBLIC" },
    
    // Leadership posts
    { authorId: users[9].id, content: "Leading 150+ engineers has taught me one thing: Technical excellence is table stakes. What separates great teams from good teams is communication, trust, and shared purpose. #EngineeringLeadership", visibility: "PUBLIC" },
    { authorId: users[9].id, content: "Scaling from 10 to 100 engineers requires completely different processes. What worked at startup scale will break at growth stage. Be ready to rebuild systems, including people systems.", visibility: "PUBLIC" },
    
    // Content/Writing posts
    { authorId: users[10].id, content: "Just published a new article on TechCrunch about the future of SaaS! 'Why Every Company Will Be a Platform Company' - check it out and let me know your thoughts 📝 #SaaS #ContentMarketing", visibility: "PUBLIC" },
    
    // CTO/Founder posts
    { authorId: users[11].id, content: "Building in public: CloudScale AI just hit $1M ARR! 🚀 Here's what we learned in our first year: 1) Product-market fit > everything 2) Hire slow, fire fast 3) Cash is king 4) Talk to users daily 5) Focus > features", visibility: "PUBLIC" },
    { authorId: users[11].id, content: "Hot take: Most startups don't need ML. They need clean data, good analytics, and smart business logic. ML is powerful but it's not magic. Build boring technology first. #Startups #MachineLearning", visibility: "PUBLIC" },
  ];

  const createdPosts: any[] = [];
  for (const post of posts) {
    const { authorId, visibility, ...postData } = post;
    const created = await prisma.post.create({
      data: {
        ...postData,
        visibility: visibility as Visibility,
        author: { connect: { id: authorId } },
      },
    });
    createdPosts.push(created);
  }
  console.log(`  ✅ Created ${posts.length} posts`);

  // ========== STEP 6B: ADD MEDIA TO POSTS ==========
  console.log("\n🖼️  Adding media to posts...");
  const postMediaData = [
    // Post 0: Sarah - Cloud infrastructure update
    { postIndex: 0, url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&q=80", contentType: "image/jpeg", size: 245000 },
    // Post 1: Sarah - React Conf speaking
    { postIndex: 1, url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80", contentType: "image/jpeg", size: 312000 },
    // Post 2: Sarah - TypeScript hot take
    { postIndex: 2, url: "https://images.unsplash.com/photo-1629654297299-c8506221ca97?w=1200&q=80", contentType: "image/jpeg", size: 198000 },
    // Post 5: TechStart Series A
    { postIndex: 5, url: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=1200&q=80", contentType: "image/jpeg", size: 287000 },
    // Post 10: Adobe design system
    { postIndex: 10, url: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80", contentType: "image/jpeg", size: 195000 },
    // Post 14: AI research paper
    { postIndex: 14, url: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&q=80", contentType: "image/jpeg", size: 220000 },
    // Post 21: CloudScale ARR milestone
    { postIndex: 21, url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80", contentType: "image/jpeg", size: 265000 },
  ];
  for (const mediaItem of postMediaData) {
    if (createdPosts[mediaItem.postIndex]) {
      await prisma.media.create({
        data: {
          postId: createdPosts[mediaItem.postIndex].id,
          url: mediaItem.url,
          contentType: mediaItem.contentType,
          size: mediaItem.size,
        },
      });
    }
  }
  console.log(`  ✅ Added media to ${postMediaData.length} posts`);

  // ========== STEP 7: CREATE REACTIONS ==========
  console.log("\n❤️  Adding reactions (80+ reactions)...");
  
  // Helper function to add random reactions
  const reactionTypes = ["LIKE", "CELEBRATE", "SUPPORT", "INSIGHTFUL"];
  const reactions: any[] = [];
  
  // Add reactions to each post (3-5 reactions per post)
  for (const post of createdPosts) {
    const numReactions = 3 + Math.floor(Math.random() * 3); // 3-5 reactions
    const reactors = users
      .filter(u => u.id !== post.authorId) // Don't react to own post
      .sort(() => 0.5 - Math.random()) // Shuffle
      .slice(0, numReactions);
    
    for (const reactor of reactors) {
      const randomType = reactionTypes[Math.floor(Math.random() * reactionTypes.length)];
      reactions.push({
        postId: post.id,
        userId: reactor.id,
        type: randomType,
      });
    }
  }

  for (const reaction of reactions) {
    await prisma.reaction.create({ data: reaction });
  }
  console.log(`  ✅ Added ${reactions.length} reactions`);

  // ========== STEP 8: CREATE COMMENTS ==========
  console.log("\n💬 Adding comments (40 comments)...");
  const comments = [
    { postId: createdPosts[0].id, authorId: users[1].id, content: "Impressive results! Would love to learn more about the architecture decisions." },
    { postId: createdPosts[0].id, authorId: users[6].id, content: "40% latency reduction is huge! Congrats to the team 🎉" },
    { postId: createdPosts[0].id, authorId: users[9].id, content: "We saw similar gains when we optimized our caching layer. Great work!" },
    
    { postId: createdPosts[1].id, authorId: users[4].id, content: "See you there! Looking forward to your talk 👍" },
    { postId: createdPosts[1].id, authorId: users[11].id, content: "Will definitely attend. RSC is game-changing." },
    
    { postId: createdPosts[2].id, authorId: users[1].id, content: "100% agree. TypeScript has become essential for team collaboration." },
    { postId: createdPosts[2].id, authorId: users[9].id, content: "We mandated TypeScript 2 years ago. Best decision we made." },
    
    { postId: createdPosts[3].id, authorId: users[0].id, content: "This is a great perspective. User-centric product development is key." },
    { postId: createdPosts[3].id, authorId: users[11].id, content: "As a founder, this resonates. Tech is just a means to an end." },
    
    { postId: createdPosts[5].id, authorId: users[5].id, content: "Huge congrats Jessica! Well deserved 🚀" },
    { postId: createdPosts[5].id, authorId: users[7].id, content: "Inspiring! Would love to connect and hear more about your journey." },
    { postId: createdPosts[5].id, authorId: users[1].id, content: "Congratulations! Sequoia backing is huge validation." },
    { postId: createdPosts[5].id, authorId: users[11].id, content: "Let's grab coffee! Would love to share fundraising notes." },
    
    { postId: createdPosts[6].id, authorId: users[1].id, content: "Couldn't agree more. Culture starts with your first hires." },
    { postId: createdPosts[6].id, authorId: users[9].id, content: "We interviewed 200+ candidates for our first 5 hires. Worth it." },
    
    { postId: createdPosts[7].id, authorId: users[2].id, content: "This is gold. Especially #3 - treating 'no' as 'not yet' kept us going." },
    
    { postId: createdPosts[8].id, authorId: users[0].id, content: "Sent you a DM! Our team is looking for ML talent." },
    { postId: createdPosts[8].id, authorId: users[6].id, content: "Know someone perfect for this. Will make an intro!" },
    
    { postId: createdPosts[10].id, authorId: users[0].id, content: "Design systems have been a game changer for our team too!" },
    { postId: createdPosts[10].id, authorId: users[4].id, content: "Exactly! It's about consistency and collaboration." },
    
    { postId: createdPosts[12].id, authorId: users[7].id, content: "Congrats on the win! ROI-driven selling always wins." },
    { postId: createdPosts[12].id, authorId: users[2].id, content: "This is how we approach sales at TechStart. Problem-solving first." },
    
    { postId: createdPosts[14].id, authorId: users[1].id, content: "Fascinating research! Will definitely read the full paper." },
    { postId: createdPosts[14].id, authorId: users[11].id, content: "This could be huge for our AI infrastructure. DM incoming!" },
    
    { postId: createdPosts[16].id, authorId: users[10].id, content: "These tactics are spot on! Video content has been a game changer for us." },
    { postId: createdPosts[16].id, authorId: users[2].id, content: "We're seeing similar results. SEO-first content is the way." },
    
    { postId: createdPosts[18].id, authorId: users[0].id, content: "THANK YOU. Not everything needs K8s. Start simple, scale when needed." },
    { postId: createdPosts[18].id, authorId: users[11].id, content: "Preach! We ran on a monolith for 2 years before microservices made sense." },
    
    { postId: createdPosts[20].id, authorId: users[0].id, content: "Communication >> Technical skills. Great leaders enable great teams." },
    { postId: createdPosts[20].id, authorId: users[2].id, content: "This! Building trust and psychological safety unlocks performance." },
    
    { postId: createdPosts[21].id, authorId: users[2].id, content: "Going through this exact transition now. What playbook did you follow?" },
    { postId: createdPosts[21].id, authorId: users[11].id, content: "So true. We had to rebuild our entire eng processes at 50 people." },
    
    { postId: createdPosts[23].id, authorId: users[2].id, content: "Congrats on the milestone! These lessons are 🔥" },
    { postId: createdPosts[23].id, authorId: users[9].id, content: "$1M ARR in a year is impressive. What was your CAC/LTV?" },
    { postId: createdPosts[23].id, authorId: users[5].id, content: "Cash is king! Too many startups burn too fast." },
    
    { postId: createdPosts[24].id, authorId: users[6].id, content: "As an ML researcher, I actually agree. Most problems don't need deep learning." },
    { postId: createdPosts[24].id, authorId: users[1].id, content: "This! Build with data and logic first. Add ML when you have PMF." },
    { postId: createdPosts[24].id, authorId: users[0].id, content: "Boring technology lets you focus on actual business problems. Smart." },
  ];

  for (const comment of comments) {
    await prisma.comment.create({ data: comment });
  }
  console.log(`  ✅ Added ${comments.length} comments`);

  // ========== STEP 8B: CREATE NEWSLETTER ARTICLE ISSUES ==========
  console.log("\n📰 Creating newsletter article issues and analytics...");

  const articleIssues = [
    {
      authorId: users[0].id,
      title: "Frontend Systems Weekly #12: React Performance Wins",
      content: "This week we improved render performance with targeted memoization and server-side caching strategies.",
      tags: [
        "newsletter:tech-insights",
        "react",
        "performance",
        `collab:${users[1].id}`,
        `collab:${users[4].id}`,
        "workflow:PUBLISHED"
      ],
      publishedAt: new Date("2026-01-18T10:00:00Z"),
      viewCount: 1840,
    },
    {
      authorId: users[0].id,
      title: "Frontend Systems Weekly #13: Type-Safe API Boundaries",
      content: "A practical approach to aligning API contracts with TypeScript types to reduce runtime defects.",
      tags: [
        "newsletter:tech-insights",
        "typescript",
        "api-design",
        `collab:${users[6].id}`,
        "workflow:PUBLISHED"
      ],
      publishedAt: new Date("2026-02-01T10:00:00Z"),
      viewCount: 2015,
    },
    {
      authorId: users[2].id,
      title: "Founder Brief #4: Hiring for Product Velocity",
      content: "How our team redesigned interview loops to shorten time-to-hire while preserving quality.",
      tags: [
        "newsletter:founder-brief",
        "hiring",
        "startup",
        `collab:${users[5].id}`,
        "workflow:PUBLISHED"
      ],
      publishedAt: new Date("2026-01-10T14:00:00Z"),
      viewCount: 1630,
    },
    {
      authorId: users[2].id,
      title: "Founder Brief #5: Revenue Retention Playbook",
      content: "Our latest approach for reducing churn through customer signal tracking and proactive outreach.",
      tags: [
        "newsletter:founder-brief",
        "retention",
        "saas",
        `collab:${users[7].id}`,
        `collab:${users[10].id}`,
        "workflow:PUBLISHED"
      ],
      publishedAt: new Date("2026-02-07T14:00:00Z"),
      viewCount: 1905,
    },
    {
      authorId: users[11].id,
      title: "Infra Notes #8: Scaling ML Inference Queues",
      content: "A field guide to queue architecture and autoscaling strategies for volatile ML workloads.",
      tags: [
        "newsletter:infra-notes",
        "ml-infra",
        "kubernetes",
        `collab:${users[8].id}`,
        "workflow:PUBLISHED"
      ],
      publishedAt: new Date("2026-01-22T16:30:00Z"),
      viewCount: 1495,
    },
    {
      authorId: users[11].id,
      title: "Infra Notes #9: Observability for AI Pipelines",
      content: "Metrics, traces, and alerting patterns that help teams debug distributed AI systems faster.",
      tags: [
        "newsletter:infra-notes",
        "observability",
        "ai",
        `collab:${users[6].id}`,
        `collab:${users[9].id}`,
        "workflow:PUBLISHED"
      ],
      publishedAt: new Date("2026-02-14T16:30:00Z"),
      viewCount: 1710,
    },
  ];

  const createdArticleIssues: any[] = [];
  for (const issue of articleIssues) {
    const createdIssue = await prisma.article.create({
      data: {
        authorId: issue.authorId,
        title: issue.title,
        content: issue.content,
        tags: issue.tags,
        isDraft: false,
        publishedAt: issue.publishedAt,
        viewCount: issue.viewCount,
      },
    });
    createdArticleIssues.push(createdIssue);
  }

  const articleReactions = [
    { articleIndex: 0, userId: users[1].id, type: "INSIGHTFUL" },
    { articleIndex: 0, userId: users[4].id, type: "LIKE" },
    { articleIndex: 0, userId: users[6].id, type: "CELEBRATE" },
    { articleIndex: 1, userId: users[2].id, type: "INSIGHTFUL" },
    { articleIndex: 1, userId: users[9].id, type: "LIKE" },
    { articleIndex: 1, userId: users[11].id, type: "SUPPORT" },
    { articleIndex: 2, userId: users[0].id, type: "LIKE" },
    { articleIndex: 2, userId: users[5].id, type: "INSIGHTFUL" },
    { articleIndex: 3, userId: users[7].id, type: "CELEBRATE" },
    { articleIndex: 3, userId: users[10].id, type: "LIKE" },
    { articleIndex: 4, userId: users[6].id, type: "INSIGHTFUL" },
    { articleIndex: 4, userId: users[9].id, type: "SUPPORT" },
    { articleIndex: 5, userId: users[0].id, type: "LIKE" },
    { articleIndex: 5, userId: users[2].id, type: "INSIGHTFUL" },
  ];

  for (const reaction of articleReactions) {
    await prisma.articleReaction.create({
      data: {
        articleId: createdArticleIssues[reaction.articleIndex].id,
        userId: reaction.userId,
        type: reaction.type as any,
      },
    });
  }

  const articleComments = [
    { articleIndex: 0, authorId: users[3].id, content: "Great tactical breakdown. Sharing with our frontend team." },
    { articleIndex: 1, authorId: users[8].id, content: "The contract-first examples are especially helpful." },
    { articleIndex: 2, authorId: users[11].id, content: "Fast hiring loops are critical at this stage. Spot on." },
    { articleIndex: 3, authorId: users[1].id, content: "Excellent retention framework. We use a similar playbook." },
    { articleIndex: 4, authorId: users[0].id, content: "Queue architecture section was super practical." },
    { articleIndex: 5, authorId: users[6].id, content: "Observability guidance is exactly what teams need." },
  ];

  for (const comment of articleComments) {
    await prisma.articleComment.create({
      data: {
        articleId: createdArticleIssues[comment.articleIndex].id,
        authorId: comment.authorId,
        content: comment.content,
      },
    });
  }

  await prisma.article.create({
    data: {
      authorId: users[0].id,
      title: 'Collaborative Draft: 2026 Engineering Planning Memo',
      content: 'Draft document for cross-functional review before publication.',
      tags: [
        'collaborative-draft',
        `collab:${users[1].id}`,
        `collab:${users[9].id}`,
        'workflow:UNDER_REVIEW'
      ],
      isDraft: true,
      publishedAt: null,
      viewCount: 0
    }
  });

  console.log(`  ✅ Created ${createdArticleIssues.length} newsletter article issues`);
  console.log(`  ✅ Added ${articleReactions.length} article reactions and ${articleComments.length} article comments`);

  // ========== STEP 9: CREATE JOB POSTINGS ==========
  console.log("\n💼 Creating job postings (8 jobs)...");
  const jobs = [
    {
      posterId: users[2].id,
      title: "Senior Full Stack Engineer",
      company: "TechStart Inc.",
      description: "Join TechStart as a founding engineer! Build the future of B2B SaaS with React, Node.js, and AWS. Equity package included.\n\nResponsibilities:\n• Design and build scalable web applications\n• Work directly with founders on product strategy\n• Own features end-to-end\n• Mentor junior engineers\n\nRequirements:\n• 5+ years of full-stack development\n• Expert in React and Node.js\n• Experience with PostgreSQL and cloud infrastructure\n• Startup experience preferred",
      location: "Austin, TX",
      employmentType: "FULL_TIME",
      jobType: "HYBRID",
      salaryMin: 140000,
      salaryMax: 180000,
    },
    {
      posterId: users[2].id,
      title: "Product Designer",
      company: "TechStart Inc.",
      description: "Design the next generation of enterprise SaaS tools. Work closely with founders and engineering.\n\nRequirements:\n• 3+ years of product design experience\n• Expert in Figma\n• Experience with design systems\n• Portfolio demonstrating SaaS product design",
      location: "Austin, TX",
      employmentType: "FULL_TIME",
      jobType: "REMOTE",
      salaryMin: 120000,
      salaryMax: 150000,
    },
    {
      posterId: users[3].id,
      title: "Senior ML Engineer",
      company: "Meta Platforms",
      description: "Build cutting-edge ML models for production systems. PyTorch, TensorFlow, and cloud ML experience required. Join our AI research team!\n\nRequirements:\n• 5+ years ML engineering experience\n• Production ML systems experience\n• PhD in CS/ML preferred\n• Publications in top-tier conferences a plus",
      location: "New York, NY",
      employmentType: "FULL_TIME",
      jobType: "ONSITE",
      salaryMin: 160000,
      salaryMax: 220000,
    },
    {
      posterId: users[5].id,
      title: "Enterprise Account Executive",
      company: "Salesforce",
      description: "Sell Salesforce solutions to Fortune 500 companies. $200K base + uncapped commission. Top performers make $400K+.\n\nResponsibilities:\n• Manage full sales cycle for enterprise accounts\n• Build C-level relationships\n• Collaborate with solution engineers\n• Exceed quarterly quotas",
      location: "Chicago, IL",
      employmentType: "FULL_TIME",
      jobType: "HYBRID",
      salaryMin: 200000,
      salaryMax: 400000,
    },
    {
      posterId: users[9].id,
      title: "Engineering Manager - Payments",
      company: "Stripe",
      description: "Lead a team of 8-10 engineers building Stripe's payment infrastructure. Experience scaling high-throughput systems required.",
      location: "San Francisco, CA",
      employmentType: "FULL_TIME",
      jobType: "ONSITE",
      salaryMin: 180000,
      salaryMax: 250000,
    },
    {
      posterId: users[11].id,
      title: "Founding ML Infrastructure Engineer",
      company: "CloudScale AI",
      description: "Join as employee #5! Build ML infrastructure for the next generation of AI applications. Huge equity stake.\n\nStack: Python, Go, Kubernetes, PyTorch, Ray",
      location: "Palo Alto, CA",
      employmentType: "FULL_TIME",
      jobType: "ONSITE",
      salaryMin: 150000,
      salaryMax: 190000,
    },
    {
      posterId: users[3].id,
      title: "Senior Product Manager - AI",
      company: "Google",
      description: "Lead product development for Google's AI initiatives. Work with world-class researchers and engineers to bring cutting-edge AI to billions of users.",
      location: "Mountain View, CA",
      employmentType: "FULL_TIME",
      jobType: "HYBRID",
      salaryMin: 170000,
      salaryMax: 230000,
    },
    {
      posterId: users[2].id,
      title: "DevOps Engineer",
      company: "TechStart Inc.",
      description: "Build and maintain cloud infrastructure for our SaaS platform. Kubernetes, AWS, Terraform experience required.",
      location: "Remote",
      employmentType: "FULL_TIME",
      jobType: "REMOTE",
      salaryMin: 130000,
      salaryMax: 160000,
    },
  ];

  const createdJobs: any[] = [];
  for (const job of jobs) {
    const { posterId, employmentType, jobType, ...jobData } = job;
    const created = await prisma.job.create({
      data: {
        ...jobData,
        employmentType: employmentType as EmploymentType,
        jobType: jobType as JobType,
        poster: { connect: { id: posterId } },
      },
    });
    createdJobs.push(created);
  }
  console.log(`  ✅ Created ${jobs.length} job postings`);

  // ========== STEP 10: CREATE JOB APPLICATIONS ==========
  console.log("\n📄 Creating job applications (12 applications)...");
  const applications = [
    { jobId: createdJobs[0].id, userId: users[0].id, status: "APPLIED" },
    { jobId: createdJobs[0].id, userId: users[8].id, status: "SHORTLISTED" },
    { jobId: createdJobs[1].id, userId: users[4].id, status: "REVIEWED" },
    { jobId: createdJobs[2].id, userId: users[6].id, status: "ACCEPTED" },
    { jobId: createdJobs[3].id, userId: users[5].id, status: "REJECTED" },
    { jobId: createdJobs[4].id, userId: users[9].id, status: "APPLIED" },
    { jobId: createdJobs[5].id, userId: users[0].id, status: "SHORTLISTED" },
    { jobId: createdJobs[5].id, userId: users[11].id, status: "REVIEWED" },
    { jobId: createdJobs[6].id, userId: users[1].id, status: "APPLIED" },
    { jobId: createdJobs[7].id, userId: users[8].id, status: "ACCEPTED" },
    { jobId: createdJobs[7].id, userId: users[0].id, status: "REJECTED" },
    { jobId: createdJobs[2].id, userId: users[11].id, status: "SHORTLISTED" },
  ];

  for (const app of applications) {
    const { jobId, userId, status } = app;
    await prisma.jobApplication.create({
      data: {
        status: status as ApplicationStatus,
        job: { connect: { id: jobId } },
        user: { connect: { id: userId } },
      },
    });
  }
  console.log(`  ✅ Created ${applications.length} applications`);

  // ========== STEP 11: CREATE CONVERSATIONS & MESSAGES ==========
  console.log("\n💬 Creating messages (10 conversations, 45+ messages)...");
  
  // Conversation 1: Sarah & Michael discussing React Conf
  const conv1 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[0].id },
          { userId: users[1].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv1.id, authorId: users[1].id, senderId: users[1].id, content: "Hey Sarah! Saw your post about React Conf. Are you giving a workshop too or just the talk?", createdAt: new Date(Date.now() - 86400000 * 2) },
      { conversationId: conv1.id, authorId: users[0].id, senderId: users[0].id, content: "Hey Michael! Just the talk for now, but I might propose a workshop on server components if there's interest 😊", createdAt: new Date(Date.now() - 86400000 * 2 + 3600000) },
      { conversationId: conv1.id, authorId: users[1].id, senderId: users[1].id, content: "That would be amazing! I'd definitely attend. The product team has questions about RSC architecture.", createdAt: new Date(Date.now() - 86400000 * 2 + 7200000) },
      { conversationId: conv1.id, authorId: users[0].id, senderId: users[0].id, content: "Let's sync up before the conf! I can share some patterns we've been using at Google.", createdAt: new Date(Date.now() - 86400000 * 2 + 10800000) },
      { conversationId: conv1.id, authorId: users[1].id, senderId: users[1].id, content: "Perfect! I'll send you a calendar invite. Coffee on me! ☕", createdAt: new Date(Date.now() - 86400000 * 2 + 14400000) },
    ],
  });

  // Conversation 2: Jessica & Alex about fundraising
  const conv2 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[2].id },
          { userId: users[9].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv2.id, authorId: users[9].id, senderId: users[9].id, content: "Congrats on the Series A! Sequoia is amazing. How long was your fundraising process?", createdAt: new Date(Date.now() - 86400000 * 5) },
      { conversationId: conv2.id, authorId: users[2].id, senderId: users[2].id, content: "Thanks Alex! It took about 3 months from first meeting to term sheet. Met with 25+ firms.", createdAt: new Date(Date.now() - 86400000 * 5 + 3600000) },
      { conversationId: conv2.id, authorId: users[9].id, senderId: users[9].id, content: "That's actually pretty fast! What do you think made the difference?", createdAt: new Date(Date.now() - 86400000 * 5 + 7200000) },
      { conversationId: conv2.id, authorId: users[2].id, senderId: users[2].id, content: "Honestly? Traction. We had strong MRR growth and customer retention numbers. Made the deck almost irrelevant.", createdAt: new Date(Date.now() - 86400000 * 5 + 10800000) },
      { conversationId: conv2.id, authorId: users[9].id, senderId: users[9].id, content: "Makes sense. Metrics > everything. Want to grab lunch next week and chat more? I'm considering fundraising for a side project.", createdAt: new Date(Date.now() - 86400000 * 5 + 14400000) },
      { conversationId: conv2.id, authorId: users[2].id, senderId: users[2].id, content: "Absolutely! I'd love to help. DM me some times that work.", createdAt: new Date(Date.now() - 86400000 * 5 + 18000000) },
    ],
  });

  // Conversation 3: David (recruiter) reaching out to Olivia
  const conv3 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[3].id },
          { userId: users[8].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv3.id, authorId: users[3].id, senderId: users[3].id, content: "Hi Olivia! I'm a recruiter at Meta and came across your profile. Very impressed with your DevOps experience. Would you be open to chatting about some opportunities we have?", createdAt: new Date(Date.now() - 86400000 * 1) },
      { conversationId: conv3.id, authorId: users[8].id, senderId: users[8].id, content: "Hi David! Thanks for reaching out. I'm pretty happy at AWS right now, but always open to learning about interesting roles. What did you have in mind?", createdAt: new Date(Date.now() - 86400000 * 1 + 7200000) },
      { conversationId: conv3.id, authorId: users[3].id, senderId: users[3].id, content: "We're building out our infrastructure team for a new AI initiative. Heavy Kubernetes and ML infrastructure work. Competitive comp package. Worth a conversation?", createdAt: new Date(Date.now() - 86400000 * 1 + 14400000) },
      { conversationId: conv3.id, authorId: users[8].id, senderId: users[8].id, content: "ML infrastructure is actually really interesting to me. Sure, let's chat! When works for you?", createdAt: new Date(Date.now() - 86400000 * 1 + 21600000) },
    ],
  });

  // Conversation 4: Emily & Sarah about design system
  const conv4 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[4].id },
          { userId: users[0].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv4.id, authorId: users[4].id, senderId: users[4].id, content: "Sarah! Your team at Google uses a design system, right? We're building one at Adobe and I'd love to pick your brain.", createdAt: new Date(Date.now() - 86400000 * 3) },
      { conversationId: conv4.id, authorId: users[0].id, senderId: users[0].id, content: "Yes! We use Material Design 3. Happy to share our experience. What specific challenges are you facing?", createdAt: new Date(Date.now() - 86400000 * 3 + 3600000) },
      { conversationId: conv4.id, authorId: users[4].id, senderId: users[4].id, content: "Mainly getting buy-in from all the product teams. Some want to keep their custom components 😅", createdAt: new Date(Date.now() - 86400000 * 3 + 7200000) },
      { conversationId: conv4.id, authorId: users[0].id, senderId: users[0].id, content: "Oh I feel that pain! We solved it by showing how much faster they could ship with the design system. Metrics helped.", createdAt: new Date(Date.now() - 86400000 * 3 + 10800000) },
    ],
  });

  // Conversation 5: Sophia & Chris about ML infrastructure
  const conv5 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[6].id },
          { userId: users[11].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv5.id, authorId: users[11].id, senderId: users[11].id, content: "Sophia! Saw your paper on transformer architectures. Mind-blowing work! 🤯", createdAt: new Date(Date.now() - 86400000 * 4) },
      { conversationId: conv5.id, authorId: users[6].id, senderId: users[6].id, content: "Thanks Chris! I actually saw CloudScale AI is hiring. The ML infrastructure space is so exciting right now.", createdAt: new Date(Date.now() - 86400000 * 4 + 3600000) },
      { conversationId: conv5.id, authorId: users[11].id, senderId: users[11].id, content: "YES! We're trying to make ML infrastructure as easy as web hosting. Would you consider joining us? Even as an advisor?", createdAt: new Date(Date.now() - 86400000 * 4 + 7200000) },
      { conversationId: conv5.id, authorId: users[6].id, senderId: users[6].id, content: "I'm committed to MIT for now, but I'd love to advise! Especially on the research side. Let's talk.", createdAt: new Date(Date.now() - 86400000 * 4 + 10800000) },
      { conversationId: conv5.id, authorId: users[11].id, senderId: users[11].id, content: "That would be incredible! I'll send over some details about what we're building. Coffee next week?", createdAt: new Date(Date.now() - 86400000 * 4 + 14400000) },
    ],
  });

  // Conversation 6: James & Robert about marketing for sales
  const conv6 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[5].id },
          { userId: users[7].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv6.id, authorId: users[5].id, senderId: users[5].id, content: "Robert, I need help! My sales team needs better marketing collateral. Your content work is 🔥", createdAt: new Date(Date.now() - 86400000 * 2) },
      { conversationId: conv6.id, authorId: users[7].id, senderId: users[7].id, content: "Happy to help James! What kind of collateral are we talking about?", createdAt: new Date(Date.now() - 86400000 * 2 + 3600000) },
      { conversationId: conv6.id, authorId: users[5].id, senderId: users[5].id, content: "Case studies mainly. We close so many deals but don't document them well. Need compelling stories.", createdAt: new Date(Date.now() - 86400000 * 2 + 7200000) },
      { conversationId: conv6.id, authorId: users[7].id, senderId: users[7].id, content: "Case studies are my specialty! Let's set up a call to discuss scope and timeline.", createdAt: new Date(Date.now() - 86400000 * 2 + 10800000) },
    ],
  });

  // Conversation 7: Jessica & Chris (fellow founders)
  const conv7 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[2].id },
          { userId: users[11].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv7.id, authorId: users[11].id, senderId: users[11].id, content: "Jessica! Founder to founder - how do you handle work-life balance? I'm drowning 😅", createdAt: new Date(Date.now() - 86400000 * 1) },
      { conversationId: conv7.id, authorId: users[2].id, senderId: users[2].id, content: "Honestly? I don't always. But I try to block weekends and protect sleep. Burnout helps nobody.", createdAt: new Date(Date.now() - 86400000 * 1 + 3600000) },
      { conversationId: conv7.id, authorId: users[11].id, senderId: users[11].id, content: "That's good advice. I've been working 80+ hour weeks. Probably not sustainable...", createdAt: new Date(Date.now() - 86400000 * 1 + 7200000) },
      { conversationId: conv7.id, authorId: users[2].id, senderId: users[2].id, content: "It's a marathon, not a sprint. Hire great people and delegate. That's what saved me.", createdAt: new Date(Date.now() - 86400000 * 1 + 10800000) },
    ],
  });

  // Conversation 8: Michael & Sophia about AI
  const conv8 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[1].id },
          { userId: users[6].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv8.id, authorId: users[1].id, senderId: users[1].id, content: "Sophia, your research is incredible. We're looking to integrate some of your work into our product roadmap at OpenAI.", createdAt: new Date(Date.now() - 86400000 * 6) },
      { conversationId: conv8.id, authorId: users[6].id, senderId: users[6].id, content: "That's so cool! Which paper are you referencing?", createdAt: new Date(Date.now() - 86400000 * 6 + 7200000) },
      { conversationId: conv8.id, authorId: users[1].id, senderId: users[1].id, content: "The efficient attention mechanisms. Could reduce our inference costs by 30%.", createdAt: new Date(Date.now() - 86400000 * 6 + 14400000) },
    ],
  });

  // Conversation 9: Maria & Emily about content + design
  const conv9 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[10].id },
          { userId: users[4].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv9.id, authorId: users[10].id, senderId: users[10].id, content: "Emily! Would you be open to collaborating on a blog post about design + content synergy?", createdAt: new Date(Date.now() - 3600000 * 5) },
      { conversationId: conv9.id, authorId: users[4].id, senderId: users[4].id, content: "Love it! I've been thinking about this exact topic. When were you thinking?", createdAt: new Date(Date.now() - 3600000 * 4) },
      { conversationId: conv9.id, authorId: users[10].id, senderId: users[10].id, content: "Next two weeks? We could co-author and publish on both our platforms.", createdAt: new Date(Date.now() - 3600000 * 3) },
    ],
  });

  // Conversation 10: Alex & Chris about engineering leadership
  const conv10 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: users[9].id },
          { userId: users[11].id },
        ],
      },
    },
  });
  
  await prisma.message.createMany({
    data: [
      { conversationId: conv10.id, authorId: users[11].id, senderId: users[11].id, content: "Alex - you've scaled teams from 10 to 150. How did you maintain culture through that growth?", createdAt: new Date(Date.now() - 3600000 * 2) },
      { conversationId: conv10.id, authorId: users[9].id, senderId: users[9].id, content: "Great question! Documentation and rituals. We wrote down our values early and reinforced them constantly.", createdAt: new Date(Date.now() - 3600000 * 1) },
      { conversationId: conv10.id, authorId: users[11].id, senderId: users[11].id, content: "Makes sense. We're at 15 people now and I already feel things slipping. Time to document!", createdAt: new Date(Date.now() - 1800000) },
    ],
  });

  console.log(`  ✅ Created 10 conversations with 45+ messages`);

  // ========== STEP 12: CREATE NOTIFICATIONS ==========
  console.log("\n🔔 Creating notifications (20 notifications)...");
  const notifications = [
    // Connection requests
    { userId: users[0].id, type: "CONNECTION_REQUEST", data: { message: "David Thompson sent you a connection request" }, read: false },
    { userId: users[7].id, type: "CONNECTION_REQUEST", data: { message: "Maria Garcia sent you a connection request" }, read: false },
    
    // Connection accepted
    { userId: users[1].id, type: "CONNECTION_ACCEPTED", data: { message: "Sarah Anderson accepted your connection request" }, read: true },
    { userId: users[2].id, type: "CONNECTION_ACCEPTED", data: { message: "Michael Chen accepted your connection request" }, read: true },
    
    // Post reactions
    { userId: users[0].id, type: "NEW_REACTION", data: { message: "Michael Chen reacted to your post" }, read: true },
    { userId: users[0].id, type: "NEW_REACTION", data: { message: "Sophia Patel reacted to your post" }, read: false },
    { userId: users[2].id, type: "NEW_REACTION", data: { message: "James Rodriguez reacted to your post" }, read: false },
    { userId: users[6].id, type: "NEW_REACTION", data: { message: "Michael Chen reacted to your post" }, read: true },
    
    // Comments
    { userId: users[0].id, type: "NEW_COMMENT", data: { message: "Michael Chen commented on your post" }, read: false },
    { userId: users[0].id, type: "NEW_COMMENT", data: { message: "Alex Kim commented on your post" }, read: false },
    { userId: users[2].id, type: "NEW_COMMENT", data: { message: "James Rodriguez commented on your post" }, read: true },
    { userId: users[6].id, type: "NEW_COMMENT", data: { message: "Chris Davis commented on your post" }, read: false },
    
    // Messages
    { userId: users[0].id, type: "NEW_MESSAGE", data: { message: "Michael Chen sent you a message" }, read: true },
    { userId: users[1].id, type: "NEW_MESSAGE", data: { message: "Sarah Anderson sent you a message" }, read: true },
    { userId: users[2].id, type: "NEW_MESSAGE", data: { message: "Alex Kim sent you a message" }, read: false },
    { userId: users[8].id, type: "NEW_MESSAGE", data: { message: "David Thompson sent you a message" }, read: false },
    
    // Job applications
    { userId: users[2].id, type: "APPLICATION_REVIEWED", data: { message: "Sarah Anderson's application is under review" }, read: true },
    { userId: users[2].id, type: "APPLICATION_SHORTLISTED", data: { message: "Olivia Brown has been shortlisted" }, read: false },
    { userId: users[3].id, type: "APPLICATION_ACCEPTED", data: { message: "Sophia Patel's application was accepted" }, read: true },
    { userId: users[5].id, type: "APPLICATION_REJECTED", data: { message: "Your application has been reviewed" }, read: false },
  ];

  for (const notif of notifications) {
    const { userId, type, ...notifData } = notif;
    await prisma.notification.create({
      data: {
        ...notifData,
        type: type as NotificationType,
        user: { connect: { id: userId } },
      },
    });
  }
  console.log(`  ✅ Created ${notifications.length} notifications`);

  // ========== STEP 13: CREATE BADGES + VERIFICATION/MODERATION DATA ==========
  console.log("\n🛡️  Creating badge + verification + moderation demo data...");

  const profileVerifiedBadge = await prisma.badge.upsert({
    where: { name: "Profile Verified" },
    update: {
      description: "Identity and profile authenticity verified by admins.",
      badgeType: BadgeType.VERIFICATION,
      isActive: true,
      iconColor: "#2563eb"
    },
    create: {
      name: "Profile Verified",
      description: "Identity and profile authenticity verified by admins.",
      badgeType: BadgeType.VERIFICATION,
      isActive: true,
      iconColor: "#2563eb",
      requirements: {
        requiresAdminReview: true,
        requiresProfileCompleteness: true
      }
    }
  });

  const risingCreatorBadge = await prisma.badge.upsert({
    where: { name: "Rising Creator" },
    update: {
      description: "Consistently publishes engaging professional content.",
      badgeType: BadgeType.ACHIEVEMENT,
      isActive: true,
      iconColor: "#7c3aed"
    },
    create: {
      name: "Rising Creator",
      description: "Consistently publishes engaging professional content.",
      badgeType: BadgeType.ACHIEVEMENT,
      isActive: true,
      iconColor: "#7c3aed"
    }
  });

  await prisma.report.createMany({
    data: [
      {
        reporterId: users[4].id,
        reportedUserId: users[4].id,
        contentType: "profile_verification",
        contentId: users[4].id,
        reason: ReportReason.OTHER,
        description: "Requesting verification for my design leadership profile and portfolio.",
        status: ReportStatus.PENDING
      },
      {
        reporterId: users[8].id,
        reportedUserId: users[8].id,
        contentType: "profile_verification",
        contentId: users[8].id,
        reason: ReportReason.OTHER,
        description: "Requesting verification based on current DevOps role and certifications.",
        status: ReportStatus.REVIEWING
      },
      {
        reporterId: users[10].id,
        reportedUserId: users[10].id,
        contentType: "profile_verification",
        contentId: users[10].id,
        reason: ReportReason.OTHER,
        description: "Verification requested; additional identity documents requested.",
        status: ReportStatus.DISMISSED,
        resolvedById: users[9].id,
        resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 12)
      }
    ]
  });

  const resolvedVerification = await prisma.report.create({
    data: {
      reporterId: users[0].id,
      reportedUserId: users[0].id,
      contentType: "profile_verification",
      contentId: users[0].id,
      reason: ReportReason.OTHER,
      description: "Profile verification request approved after admin review.",
      status: ReportStatus.RESOLVED,
      resolvedById: users[9].id,
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24)
    }
  });

  const moderationReport = await prisma.report.create({
    data: {
      reporterId: users[7].id,
      reportedUserId: users[11].id,
      contentType: "post",
      contentId: createdPosts[24].id,
      reason: ReportReason.MISINFORMATION,
      description: "Potentially misleading statement about ML applicability in regulated contexts.",
      status: ReportStatus.RESOLVED,
      resolvedById: users[9].id,
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 8)
    }
  });

  await prisma.userBadge.createMany({
    data: [
      {
        userId: users[0].id,
        badgeId: profileVerifiedBadge.id,
        awardedBy: users[9].id,
        reason: "Profile verification approved"
      },
      {
        userId: users[2].id,
        badgeId: risingCreatorBadge.id,
        awardedBy: users[9].id,
        reason: "Consistent thought leadership and high-quality posting"
      }
    ],
    skipDuplicates: true
  });

  await prisma.moderationLog.createMany({
    data: [
      {
        reportId: resolvedVerification.id,
        moderatorId: users[9].id,
        targetUserId: users[0].id,
        contentType: "profile_verification",
        contentId: users[0].id,
        action: ModerationAction.WARN,
        reason: "Verification approved",
        notes: "Identity and profile details validated."
      },
      {
        reportId: moderationReport.id,
        moderatorId: users[9].id,
        targetUserId: users[11].id,
        contentType: "post",
        contentId: createdPosts[24].id,
        action: ModerationAction.WARN,
        reason: "Context added to reported post",
        notes: "Resolved with warning; no content removal needed."
      }
    ]
  });

  console.log("  ✅ Seeded verification requests across pending/reviewing/resolved/dismissed states");
  console.log("  ✅ Seeded badges and awarded demo user badges");
  console.log("  ✅ Seeded moderation report and moderation logs");

  await prisma.appeal.createMany({
    data: [
      {
        userId: users[10].id,
        contentType: 'post',
        contentId: createdPosts[22].id,
        reason: 'Post removed in error',
        description: 'The post was educational content and did not violate policy.',
        status: AppealStatus.PENDING
      },
      {
        userId: users[7].id,
        contentType: 'comment',
        contentId: createdPosts[16].id,
        reason: 'Comment context misunderstood',
        description: 'Comment was constructive feedback, not harassment.',
        status: AppealStatus.UNDER_REVIEW,
        reviewedById: users[9].id,
        reviewerNotes: 'Under active review by moderation team.'
      },
      {
        userId: users[0].id,
        contentType: 'profile',
        contentId: users[0].id,
        reason: 'Profile restriction appeal',
        description: 'Profile visibility action was applied due to a false positive.',
        status: AppealStatus.APPROVED,
        reviewedById: users[9].id,
        reviewedAt: new Date(Date.now() - 1000 * 60 * 60 * 36),
        reviewerNotes: 'Appeal approved. Restriction has been lifted.'
      },
      {
        userId: users[11].id,
        contentType: 'account',
        contentId: users[11].id,
        reason: 'Account warning dispute',
        description: 'Requesting reversal of warning due to policy misclassification.',
        status: AppealStatus.REJECTED,
        reviewedById: users[9].id,
        reviewedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
        reviewerNotes: 'Appeal rejected after full policy review.'
      }
    ]
  });

  console.log("  ✅ Seeded appeals across pending/review/approved/rejected states");

  // ========== SUMMARY ==========
  console.log("\n");
  console.log("=".repeat(60));
  console.log("🎉 SEED COMPLETED SUCCESSFULLY!");
  console.log("=".repeat(60));
  console.log("\n📊 DEMO DATA SUMMARY:");
  console.log(`  👥 Users: ${users.length}`);
  console.log(`  💼 Work Experiences: 24`);
  console.log(`  🎓 Education Records: 12`);
  console.log(`  🛠️  Skills: 48+`);
  console.log(`  🤝 Connections: 30`);
  console.log(`  📝 Posts: ${createdPosts.length}`);
  console.log(`  📰 Newsletter Issues: ${createdArticleIssues.length}`);
  console.log(`  ❤️  Reactions: ${reactions.length}+`);
  console.log(`  💬 Comments: ${comments.length}`);
  console.log(`  💼 Job Postings: ${createdJobs.length}`);
  console.log(`  📄 Job Applications: ${applications.length}`);
  console.log(`  💬 Conversations: 10`);
  console.log(`  📨 Messages: 45+`);
  console.log(`  🔔 Notifications: ${notifications.length}`);
  console.log(`  🛡️  Verification Requests: 4`);
  console.log(`  🏅 Badge Definitions: 2`);
  console.log(`  ✅ Awarded Badges: 2`);
  console.log(`  🧾 Moderation Logs: 2`);
  console.log(`  📨 Appeals: 4`);
  console.log("\n📧 DEMO LOGIN CREDENTIALS:");
  console.log("  Email: sarah.anderson@demo.com");
  console.log("  Email: michael.chen@demo.com");
  console.log("  Email: jessica.martinez@demo.com");
  console.log("  Email: ... (any @demo.com user)");
  console.log("  Password: demo1234 (for all accounts)");
  console.log("\n✅ Your LinkedIn clone is now fully populated with realistic demo data!");
  console.log("=".repeat(60));
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
