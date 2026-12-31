import { prisma } from "../lib/db";
import { ApplicationStatus, ConnectionStatus, EmploymentType, JobType, NotificationType, ReactionType, Visibility } from "@prisma/client";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Starting comprehensive seed...");
  console.log("📊 This will populate: Users, Profiles, Experience, Education, Skills, Posts, Comments, Connections, Jobs, Applications, Messages, and more!\n");

  // Clear existing demo users (cascades will handle related data)
  console.log("🗑️  Clearing existing demo data...");
  
  // Delete notifications first (not cascading)
  await prisma.notification.deleteMany({
    where: {
      user: {
        email: {
          endsWith: "@demo.com",
        },
      },
    },
  });
  
  await prisma.user.deleteMany({
    where: {
      email: {
        endsWith: "@demo.com",
      },
    },
  });

  // ========== STEP 1: CREATE USERS ==========
  console.log("\n👥 Creating demo users...");
  const demoUsers = [
    {
      email: "sarah.anderson@demo.com",
      name: "Sarah Anderson",
      password: "demo1234",
      premiumTier: "FREE",
      headline: "Senior Software Engineer @ Google",
      bio: "Full-stack developer passionate about React, Node.js, and cloud architecture. Building scalable systems that impact millions of users.",
      location: "San Francisco, CA",
    },
    {
      email: "michael.chen@demo.com",
      name: "Michael Chen",
      password: "demo1234",
      premiumTier: "PREMIUM",
      headline: "Product Manager | AI & Machine Learning",
      bio: "Leading product development for cutting-edge AI solutions. Former PM at Microsoft. MBA from Stanford.",
      location: "Seattle, WA",
    },
    {
      email: "jessica.martinez@demo.com",
      name: "Jessica Martinez",
      password: "demo1234",
      premiumTier: "BUSINESS",
      headline: "Founder & CEO @ TechStart Inc.",
      bio: "Serial entrepreneur building the future of SaaS. Raised $5M Series A. Forbes 30 Under 30.",
      location: "Austin, TX",
    },
    {
      email: "david.thompson@demo.com",
      name: "David Thompson",
      password: "demo1234",
      premiumTier: "RECRUITER_LITE",
      headline: "Senior Technical Recruiter | FAANG",
      bio: "Connecting top engineering talent with amazing opportunities. Specialized in AI/ML and cloud computing roles.",
      location: "New York, NY",
    },
    {
      email: "emily.williams@demo.com",
      name: "Emily Williams",
      password: "demo1234",
      premiumTier: "FREE",
      headline: "UX/UI Designer | Design Systems Specialist",
      bio: "Creating delightful user experiences through thoughtful design. Adobe Creative Cloud expert. Design thinking advocate.",
      location: "Los Angeles, CA",
    },
    {
      email: "james.rodriguez@demo.com",
      name: "James Rodriguez",
      password: "demo1234",
      premiumTier: "SALES_NAVIGATOR",
      headline: "Enterprise Sales Director @ Salesforce",
      bio: "Helping Fortune 500 companies transform their sales processes. 10+ years in B2B SaaS. Top 1% performer.",
      location: "Chicago, IL",
    },
    {
      email: "sophia.patel@demo.com",
      name: "Sophia Patel",
      password: "demo1234",
      premiumTier: "PREMIUM",
      headline: "Data Scientist | PhD in Machine Learning",
      bio: "Turning data into actionable insights. Published researcher in deep learning. Python, TensorFlow, PyTorch enthusiast.",
      location: "Boston, MA",
    },
    {
      email: "robert.johnson@demo.com",
      name: "Robert Johnson",
      password: "demo1234",
      premiumTier: "FREE",
      headline: "Marketing Manager | Digital Strategy Expert",
      bio: "Growth marketing and brand building. SEO, content marketing, and social media strategist. Coffee addict ☕",
      location: "Denver, CO",
    },
    {
      email: "olivia.brown@demo.com",
      name: "Olivia Brown",
      password: "demo1234",
      premiumTier: "FREE",
      headline: "DevOps Engineer | Cloud Infrastructure",
      bio: "Building reliable, scalable infrastructure. Kubernetes, Docker, AWS expert. Passionate about automation and CI/CD.",
      location: "Portland, OR",
    },
    {
      email: "alex.kim@demo.com",
      name: "Alex Kim",
      password: "demo1234",
      premiumTier: "PREMIUM",
      headline: "VP Engineering @ Stripe",
      bio: "Leading engineering teams to build world-class payment systems. Former Google, ex-Amazon. Scaling startups to unicorns.",
      location: "San Francisco, CA",
    },
    {
      email: "maria.garcia@demo.com",
      name: "Maria Garcia",
      password: "demo1234",
      premiumTier: "FREE",
      headline: "Content Writer | Tech & SaaS Specialist",
      bio: "Crafting compelling narratives for tech companies. Published in TechCrunch, VentureBeat. SEO & storytelling enthusiast.",
      location: "Miami, FL",
    },
    {
      email: "chris.davis@demo.com",
      name: "Chris Davis",
      password: "demo1234",
      premiumTier: "BUSINESS",
      headline: "CTO & Co-Founder @ CloudScale AI",
      bio: "Building next-gen AI infrastructure. Stanford CS dropout. Passionate about distributed systems and machine learning.",
      location: "Palo Alto, CA",
    },
  ];

  const createdUsers: any[] = [];
  for (const user of demoUsers) {
    const passwordHash = await bcrypt.hash(user.password, 10);

    const created = await prisma.user.create({
      data: {
        email: user.email,
        name: user.name,
        passwordHash,
        image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`,
        premiumTier: user.premiumTier as any,
        profile: {
          create: {
            about: user.bio,
          },
        },
      },
      include: { profile: true },
    });

    createdUsers.push(created);
    console.log(`  ✅ ${created.name} (${user.premiumTier})`);
  }

  // ========== STEP 2: CREATE EXPERIENCE ==========
  console.log("\n💼 Adding work experience...");
  const experiences = [
    { profileId: createdUsers[0].profile.id, title: "Senior Software Engineer", company: "Google", location: "San Francisco, CA", startDate: new Date("2021-01-01"), isCurrent: true, description: "Leading development of cloud infrastructure services" },
    { profileId: createdUsers[0].profile.id, title: "Software Engineer", company: "Meta", location: "Menlo Park, CA", startDate: new Date("2019-06-01"), endDate: new Date("2020-12-31"), description: "Worked on React and GraphQL optimization" },
    { profileId: createdUsers[1].profile.id, title: "Product Manager", company: "OpenAI", location: "San Francisco, CA", startDate: new Date("2022-03-01"), isCurrent: true, description: "Leading AI product strategy and roadmap" },
    { profileId: createdUsers[1].profile.id, title: "Senior PM", company: "Microsoft", location: "Seattle, WA", startDate: new Date("2019-01-01"), endDate: new Date("2022-02-28"), description: "Led Azure ML product development" },
    { profileId: createdUsers[2].profile.id, title: "Founder & CEO", company: "TechStart Inc.", location: "Austin, TX", startDate: new Date("2023-01-01"), isCurrent: true, description: "Building next-gen SaaS platform. Raised $5M Series A" },
    { profileId: createdUsers[3].profile.id, title: "Sr. Technical Recruiter", company: "Meta", location: "New York, NY", startDate: new Date("2020-06-01"), isCurrent: true, description: "Recruiting top engineering talent for AI/ML teams" },
    { profileId: createdUsers[4].profile.id, title: "Lead UX Designer", company: "Adobe", location: "Los Angeles, CA", startDate: new Date("2021-08-01"), isCurrent: true, description: "Designing next-gen design tools" },
    { profileId: createdUsers[5].profile.id, title: "Enterprise Sales Director", company: "Salesforce", location: "Chicago, IL", startDate: new Date("2019-01-01"), isCurrent: true, description: "Leading enterprise sales team, $50M+ quota" },
  ];

  for (const exp of experiences) {
    await prisma.experience.create({ data: exp });
  }
  console.log(`  ✅ Added ${experiences.length} work experiences`);

  // ========== STEP 3: CREATE EDUCATION ==========
  console.log("\n🎓 Adding education...");
  const education = [
    { profileId: createdUsers[0].profile.id, school: "Stanford University", degree: "BS Computer Science", fieldOfStudy: "Computer Science", startDate: new Date("2015-09-01"), endDate: new Date("2019-06-01") },
    { profileId: createdUsers[1].profile.id, school: "Stanford GSB", degree: "MBA", fieldOfStudy: "Business Administration", startDate: new Date("2017-09-01"), endDate: new Date("2019-06-01") },
    { profileId: createdUsers[1].profile.id, school: "UC Berkeley", degree: "BS Engineering", fieldOfStudy: "Electrical Engineering", startDate: new Date("2011-09-01"), endDate: new Date("2015-05-01") },
    { profileId: createdUsers[2].profile.id, school: "MIT", degree: "BS Business", fieldOfStudy: "Entrepreneurship", startDate: new Date("2014-09-01"), endDate: new Date("2018-05-01") },
    { profileId: createdUsers[6].profile.id, school: "MIT", degree: "PhD Machine Learning", fieldOfStudy: "Computer Science", startDate: new Date("2016-09-01"), endDate: new Date("2022-05-01") },
  ];

  for (const edu of education) {
    await prisma.education.create({ data: edu });
  }
  console.log(`  ✅ Added ${education.length} education records`);

  // ========== STEP 4: CREATE SKILLS ==========
  console.log("\n🛠️  Adding skills...");
  const skills = [
    { profileId: createdUsers[0].profile.id, name: "React" },
    { profileId: createdUsers[0].profile.id, name: "Node.js" },
    { profileId: createdUsers[0].profile.id, name: "TypeScript" },
    { profileId: createdUsers[0].profile.id, name: "Cloud Architecture" },
    { profileId: createdUsers[1].profile.id, name: "Product Management" },
    { profileId: createdUsers[1].profile.id, name: "AI/ML Strategy" },
    { profileId: createdUsers[1].profile.id, name: "Agile" },
    { profileId: createdUsers[2].profile.id, name: "Leadership" },
    { profileId: createdUsers[2].profile.id, name: "Fundraising" },
    { profileId: createdUsers[2].profile.id, name: "SaaS" },
    { profileId: createdUsers[4].profile.id, name: "UI/UX Design" },
    { profileId: createdUsers[4].profile.id, name: "Figma" },
    { profileId: createdUsers[4].profile.id, name: "Design Systems" },
    { profileId: createdUsers[6].profile.id, name: "Python" },
    { profileId: createdUsers[6].profile.id, name: "TensorFlow" },
    { profileId: createdUsers[6].profile.id, name: "Deep Learning" },
  ];

  for (const skill of skills) {
    await prisma.skill.create({ data: skill });
  }
  console.log(`  ✅ Added ${skills.length} skills`);

  // ========== STEP 5: CREATE CONNECTIONS ==========
  console.log("\n🤝 Creating connections...");
  const connections = [
    { fromUserId: createdUsers[0].id, toUserId: createdUsers[1].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[0].id, toUserId: createdUsers[2].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[0].id, toUserId: createdUsers[4].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[0].id, toUserId: createdUsers[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[1].id, toUserId: createdUsers[2].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[1].id, toUserId: createdUsers[3].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[1].id, toUserId: createdUsers[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[2].id, toUserId: createdUsers[5].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[2].id, toUserId: createdUsers[7].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[3].id, toUserId: createdUsers[0].id, status: ConnectionStatus.PENDING },
    { fromUserId: createdUsers[4].id, toUserId: createdUsers[6].id, status: ConnectionStatus.ACCEPTED },
    { fromUserId: createdUsers[5].id, toUserId: createdUsers[7].id, status: ConnectionStatus.ACCEPTED },
  ];

  for (const conn of connections) {
    await prisma.connection.create({ data: conn });
  }
  console.log(`  ✅ Created ${connections.length} connections`);

  // ========== STEP 6: CREATE POSTS ==========
  console.log("\n📝 Creating posts...");
  const posts = [
    { 
      authorId: createdUsers[0].id, 
      content: "Just shipped a major update to our cloud infrastructure! 🚀 Reduced latency by 40% and improved reliability. Proud of the team's hard work over the past 3 months. #CloudComputing #Engineering", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[0].id, 
      content: "Excited to share that I'll be speaking at React Conf 2026! Topic: 'Building Scalable Real-time Applications with React Server Components'. Who else is attending? 🎤", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[1].id, 
      content: "The future of AI is not just about the technology—it's about understanding user needs and building products that truly make a difference. Here's what I've learned leading AI product teams... (Thread 🧵)", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[2].id, 
      content: "🎉 Huge milestone! TechStart just closed our $5M Series A led by Sequoia Capital. We're building the future of B2B SaaS and this is just the beginning. Grateful to our investors, team, and early customers. Here's what's next...", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[2].id, 
      content: "Founder tip: Your first 10 hires will define your company culture. Hire for values, train for skills. We've been incredibly intentional about this at TechStart. #Startups #Leadership", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[3].id, 
      content: "Hiring! Looking for 3 Senior ML Engineers to join our AI research team. Must have experience with PyTorch and production ML systems. DM me if interested! 📩 #Hiring #MachineLearning", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[4].id, 
      content: "Design systems are not just component libraries—they're a shared language between design and engineering. Here's how we built Adobe's design system to scale across 50+ products... 🎨", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[5].id, 
      content: "Just closed a $2M deal with a Fortune 500 company! 💼 The key? Understanding their pain points and demonstrating clear ROI. Sales is about solving problems, not pushing products. #Sales #B2B", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[6].id, 
      content: "Published a new research paper on transformer architectures! 📄 'Efficient Attention Mechanisms for Large-Scale Language Models' - now available on arXiv. Excited to share our findings with the community. #AI #Research", 
      visibility: "PUBLIC" 
    },
    { 
      authorId: createdUsers[7].id, 
      content: "Content marketing isn't dead—it's evolved. Here are 5 strategies that drove 300% growth in organic traffic for our B2B SaaS: 1) SEO-first approach 2) Video content 3) Community building 4) Thought leadership 5) Data-driven iteration 📈", 
      visibility: "PUBLIC" 
    },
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
  // Sarah Anderson's posts (createdPosts[0] = cloud infra, createdPosts[1] = React Conf)
  // Also add media to a few other posts for variety
  const postMediaData = [
    // Post 0: Cloud infrastructure update
    {
      postIndex: 0,
      url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&q=80",
      contentType: "image/jpeg",
      size: 245000,
    },
    // Post 1: React Conf speaking engagement
    {
      postIndex: 1,
      url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80",
      contentType: "image/jpeg",
      size: 312000,
    },
    // Post 3: TechStart Series A announcement
    {
      postIndex: 3,
      url: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=1200&q=80",
      contentType: "image/jpeg",
      size: 287000,
    },
    // Post 6: Design systems at Adobe
    {
      postIndex: 6,
      url: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=80",
      contentType: "image/jpeg",
      size: 195000,
    },
    // Post 8: AI research paper
    {
      postIndex: 8,
      url: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&q=80",
      contentType: "image/jpeg",
      size: 220000,
    },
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

  // ========== STEP 7: CREATE POST REACTIONS ==========
  console.log("\n❤️  Adding reactions to posts...");
  const reactions = [
    { postId: createdPosts[0].id, userId: createdUsers[1].id, type: "LIKE" },
    { postId: createdPosts[0].id, userId: createdUsers[2].id, type: "LIKE" },
    { postId: createdPosts[0].id, userId: createdUsers[4].id, type: "CELEBRATE" },
    { postId: createdPosts[0].id, userId: createdUsers[6].id, type: "LIKE" },
    { postId: createdPosts[1].id, userId: createdUsers[1].id, type: "SUPPORT" },
    { postId: createdPosts[1].id, userId: createdUsers[4].id, type: "LIKE" },
    { postId: createdPosts[2].id, userId: createdUsers[0].id, type: "INSIGHTFUL" },
    { postId: createdPosts[2].id, userId: createdUsers[2].id, type: "LIKE" },
    { postId: createdPosts[2].id, userId: createdUsers[6].id, type: "LIKE" },
    { postId: createdPosts[3].id, userId: createdUsers[0].id, type: "CELEBRATE" },
    { postId: createdPosts[3].id, userId: createdUsers[1].id, type: "CELEBRATE" },
    { postId: createdPosts[3].id, userId: createdUsers[5].id, type: "CELEBRATE" },
    { postId: createdPosts[3].id, userId: createdUsers[7].id, type: "LIKE" },
    { postId: createdPosts[4].id, userId: createdUsers[1].id, type: "INSIGHTFUL" },
    { postId: createdPosts[4].id, userId: createdUsers[5].id, type: "LIKE" },
    { postId: createdPosts[6].id, userId: createdUsers[0].id, type: "LIKE" },
    { postId: createdPosts[6].id, userId: createdUsers[1].id, type: "INSIGHTFUL" },
    { postId: createdPosts[8].id, userId: createdUsers[0].id, type: "LIKE" },
    { postId: createdPosts[8].id, userId: createdUsers[1].id, type: "INSIGHTFUL" },
    { postId: createdPosts[8].id, userId: createdUsers[4].id, type: "LIKE" },
  ];

  for (const reaction of reactions) {
    const { postId, userId, type } = reaction;
    await prisma.reaction.create({
      data: {
        type: type as ReactionType,
        post: { connect: { id: postId } },
        user: { connect: { id: userId } },
      },
    });
  }
  console.log(`  ✅ Added ${reactions.length} reactions`);

  // ========== STEP 8: CREATE COMMENTS ==========
  console.log("\n💬 Adding comments...");
  const comments = [
    { postId: createdPosts[0].id, authorId: createdUsers[1].id, content: "Impressive results! Would love to learn more about the architecture decisions." },
    { postId: createdPosts[0].id, authorId: createdUsers[6].id, content: "40% latency reduction is huge! Congrats to the team 🎉" },
    { postId: createdPosts[1].id, authorId: createdUsers[4].id, content: "See you there! Looking forward to your talk 👍" },
    { postId: createdPosts[2].id, authorId: createdUsers[0].id, content: "This is a great perspective. User-centric product development is key." },
    { postId: createdPosts[3].id, authorId: createdUsers[5].id, content: "Huge congrats Jessica! Well deserved 🚀" },
    { postId: createdPosts[3].id, authorId: createdUsers[7].id, content: "Inspiring! Would love to connect and hear more about your journey." },
    { postId: createdPosts[4].id, authorId: createdUsers[1].id, content: "Couldn't agree more. Culture starts with your first hires." },
    { postId: createdPosts[6].id, authorId: createdUsers[0].id, content: "Design systems have been a game changer for our team too!" },
    { postId: createdPosts[8].id, authorId: createdUsers[1].id, content: "Fascinating research! Will definitely read the full paper." },
  ];

  for (const comment of comments) {
    await prisma.comment.create({ data: comment });
  }
  console.log(`  ✅ Added ${comments.length} comments`);

  // ========== STEP 9: CREATE JOBS ==========
  console.log("\n💼 Creating job postings...");
  const jobs = [
    {
      posterId: createdUsers[2].id,
      title: "Senior Full Stack Engineer",
      company: "TechStart Inc.",
      description: "Join TechStart as a founding engineer! Build the future of B2B SaaS with React, Node.js, and AWS. Equity package included.",
      location: "Austin, TX",
      employmentType: "FULL_TIME",
      jobType: "HYBRID",
      salaryMin: 140000,
      salaryMax: 180000,
    },
    {
      posterId: createdUsers[2].id,
      title: "Product Designer",
      company: "TechStart Inc.",
      description: "Design the next generation of enterprise SaaS tools. Work closely with founders and engineering. Must have experience with Figma and design systems.",
      location: "Austin, TX",
      employmentType: "FULL_TIME",
      jobType: "REMOTE",
      salaryMin: 120000,
      salaryMax: 150000,
    },
    {
      posterId: createdUsers[3].id,
      title: "Senior ML Engineer",
      company: "Meta Platforms",
      description: "Build cutting-edge ML models for production systems. PyTorch, TensorFlow, and cloud ML experience required. Join our AI research team!",
      location: "New York, NY",
      employmentType: "FULL_TIME",
      jobType: "ONSITE",
      salaryMin: 160000,
      salaryMax: 220000,
    },
    {
      posterId: createdUsers[5].id,
      title: "Enterprise Account Executive",
      company: "Salesforce",
      description: "Sell Salesforce solutions to Fortune 500 companies. $200K base + uncapped commission. Top performers make $400K+.",
      location: "Chicago, IL",
      employmentType: "FULL_TIME",
      jobType: "HYBRID",
      salaryMin: 200000,
      salaryMax: 400000,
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
  console.log("\n📄 Creating job applications...");
  const applications = [
    { jobId: createdJobs[0].id, userId: createdUsers[0].id, status: "APPLIED" },
    { jobId: createdJobs[1].id, userId: createdUsers[4].id, status: "SHORTLISTED" },
    { jobId: createdJobs[2].id, userId: createdUsers[6].id, status: "ACCEPTED" },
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

  // ========== STEP 12: CREATE NOTIFICATIONS ==========
  console.log("\n🔔 Creating notifications...");
  const notifications = [
    { userId: createdUsers[0].id, type: "CONNECTION_REQUEST", read: false },
    { userId: createdUsers[0].id, type: "NEW_REACTION", read: true },
    { userId: createdUsers[0].id, type: "NEW_COMMENT", read: false },
    { userId: createdUsers[1].id, type: "CONNECTION_ACCEPTED", read: true },
    { userId: createdUsers[2].id, type: "APPLICATION_REVIEWED", read: false },
    { userId: createdUsers[4].id, type: "NEW_MESSAGE", read: false },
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

  console.log("\n✨ ========================================");
  console.log("🎉 COMPREHENSIVE SEED COMPLETED!");
  console.log("========================================");
  console.log("\n📊 Summary:");
  console.log(`   👥 Users: ${createdUsers.length}`);
  console.log(`   💼 Experiences: ${experiences.length}`);
  console.log(`   🎓 Education: ${education.length}`);
  console.log(`   🛠️  Skills: ${skills.length}`);
  console.log(`   🤝 Connections: ${connections.length}`);
  console.log(`   📝 Posts: ${createdPosts.length}`);
  console.log(`   ❤️  Reactions: ${reactions.length}`);
  console.log(`   💬 Comments: ${comments.length}`);
  console.log(`   💼 Jobs: ${createdJobs.length}`);
  console.log(`   📄 Applications: ${applications.length}`);
  console.log(`   🔔 Notifications: ${notifications.length}`);
  console.log("\n✅ All demo data is now in the database!\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
