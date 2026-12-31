-- ============================================
-- COMPREHENSIVE SCHEMA ADDITIONS
-- All remaining LinkedIn Clone features
-- ============================================

-- ============================================
-- PROFILE ENHANCEMENTS
-- ============================================

-- Languages
CREATE TABLE IF NOT EXISTS ProfileLanguage (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  language TEXT NOT NULL,
  proficiency TEXT NOT NULL, -- Native, Professional, Limited, Elementary
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_profile_language_profile ON ProfileLanguage(profileId);

-- Certifications (separate from course certificates)
CREATE TABLE IF NOT EXISTS Certification (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  name TEXT NOT NULL,
  issuingOrganization TEXT NOT NULL,
  issueDate TIMESTAMP,
  expirationDate TIMESTAMP,
  credentialId TEXT,
  credentialUrl TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_certification_profile ON Certification(profileId);

-- Publications
CREATE TABLE IF NOT EXISTS Publication (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  title TEXT NOT NULL,
  publisher TEXT,
  publicationDate TIMESTAMP,
  url TEXT,
  description TEXT,
  authors TEXT, -- JSON array of co-authors
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_publication_profile ON Publication(profileId);

-- Patents
CREATE TABLE IF NOT EXISTS Patent (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  title TEXT NOT NULL,
  patentNumber TEXT,
  patentOffice TEXT,
  issueDate TIMESTAMP,
  url TEXT,
  description TEXT,
  inventors TEXT, -- JSON array of co-inventors
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_patent_profile ON Patent(profileId);

-- Projects
CREATE TABLE IF NOT EXISTS Project (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  url TEXT,
  startDate TIMESTAMP,
  endDate TIMESTAMP,
  currentlyWorking BOOLEAN DEFAULT false,
  associatedWith TEXT, -- Company or school name
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_project_profile ON Project(profileId);

-- Volunteer Experience
CREATE TABLE IF NOT EXISTS VolunteerExperience (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  role TEXT NOT NULL,
  organization TEXT NOT NULL,
  cause TEXT,
  startDate TIMESTAMP,
  endDate TIMESTAMP,
  currentlyVolunteering BOOLEAN DEFAULT false,
  description TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_volunteer_profile ON VolunteerExperience(profileId);

-- Honors & Awards
CREATE TABLE IF NOT EXISTS HonorAward (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL,
  title TEXT NOT NULL,
  issuer TEXT,
  issueDate TIMESTAMP,
  description TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);
CREATE INDEX idx_honor_profile ON HonorAward(profileId);

-- Pronunciation Audio
CREATE TABLE IF NOT EXISTS Pronunciation (
  id TEXT PRIMARY KEY,
  profileId TEXT NOT NULL UNIQUE,
  audioUrl TEXT NOT NULL,
  duration INTEGER, -- in seconds
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (profileId) REFERENCES Profile(id) ON DELETE CASCADE
);

-- ============================================
-- FEED ENHANCEMENTS
-- ============================================

-- Polls
CREATE TABLE IF NOT EXISTS Poll (
  id TEXT PRIMARY KEY,
  postId TEXT NOT NULL UNIQUE,
  question TEXT NOT NULL,
  duration INTEGER, -- in hours
  endsAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (postId) REFERENCES Post(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS PollOption (
  id TEXT PRIMARY KEY,
  pollId TEXT NOT NULL,
  optionText TEXT NOT NULL,
  voteCount INTEGER DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pollId) REFERENCES Poll(id) ON DELETE CASCADE
);
CREATE INDEX idx_poll_option_poll ON PollOption(pollId);

CREATE TABLE IF NOT EXISTS PollVote (
  id TEXT PRIMARY KEY,
  pollId TEXT NOT NULL,
  optionId TEXT NOT NULL,
  userId TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pollId) REFERENCES Poll(id) ON DELETE CASCADE,
  FOREIGN KEY (optionId) REFERENCES PollOption(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(pollId, userId)
);
CREATE INDEX idx_poll_vote_poll ON PollVote(pollId);
CREATE INDEX idx_poll_vote_user ON PollVote(userId);

-- Hashtag Following
CREATE TABLE IF NOT EXISTS HashtagFollow (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  hashtag TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(userId, hashtag)
);
CREATE INDEX idx_hashtag_follow_user ON HashtagFollow(userId);
CREATE INDEX idx_hashtag_follow_hashtag ON HashtagFollow(hashtag);

-- Saved Posts
CREATE TABLE IF NOT EXISTS SavedPost (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  postId TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  FOREIGN KEY (postId) REFERENCES Post(id) ON DELETE CASCADE,
  UNIQUE(userId, postId)
);
CREATE INDEX idx_saved_post_user ON SavedPost(userId);

-- Trending Topics
CREATE TABLE IF NOT EXISTS TrendingTopic (
  id TEXT PRIMARY KEY,
  hashtag TEXT NOT NULL UNIQUE,
  postCount INTEGER DEFAULT 0,
  engagementScore DECIMAL(10,2) DEFAULT 0,
  trendingRank INTEGER,
  lastCalculated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_trending_rank ON TrendingTopic(trendingRank);

-- ============================================
-- MESSAGING ENHANCEMENTS
-- ============================================

-- Message Reactions
CREATE TABLE IF NOT EXISTS MessageReaction (
  id TEXT PRIMARY KEY,
  messageId TEXT NOT NULL,
  userId TEXT NOT NULL,
  emoji TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (messageId) REFERENCES Message(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(messageId, userId, emoji)
);
CREATE INDEX idx_message_reaction_message ON MessageReaction(messageId);

-- ============================================
-- JOBS ENHANCEMENTS
-- ============================================

-- Resume Templates
CREATE TABLE IF NOT EXISTS ResumeTemplate (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  name TEXT NOT NULL,
  isPrimary BOOLEAN DEFAULT false,
  resumeData TEXT, -- JSON string of parsed resume
  fileUrl TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_resume_template_user ON ResumeTemplate(userId);

-- Referral Requests
CREATE TABLE IF NOT EXISTS ReferralRequest (
  id TEXT PRIMARY KEY,
  jobId TEXT NOT NULL,
  requesterId TEXT NOT NULL,
  referrerId TEXT,
  status TEXT DEFAULT 'pending', -- pending, accepted, declined
  message TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (jobId) REFERENCES CompanyJob(id) ON DELETE CASCADE,
  FOREIGN KEY (requesterId) REFERENCES User(id) ON DELETE CASCADE,
  FOREIGN KEY (referrerId) REFERENCES User(id) ON DELETE SET NULL
);
CREATE INDEX idx_referral_request_job ON ReferralRequest(jobId);
CREATE INDEX idx_referral_request_requester ON ReferralRequest(requesterId);
CREATE INDEX idx_referral_request_referrer ON ReferralRequest(referrerId);

-- Company Reviews
CREATE TABLE IF NOT EXISTS CompanyReview (
  id TEXT PRIMARY KEY,
  companyId TEXT NOT NULL,
  userId TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT NOT NULL,
  pros TEXT,
  cons TEXT,
  isCurrentEmployee BOOLEAN DEFAULT false,
  jobTitle TEXT,
  verified BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_company_review_company ON CompanyReview(companyId);
CREATE INDEX idx_company_review_user ON CompanyReview(userId);

-- ============================================
-- LEARNING ENHANCEMENTS
-- ============================================

-- Learning Paths
CREATE TABLE IF NOT EXISTS LearningPath (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  difficulty TEXT, -- beginner, intermediate, advanced
  estimatedHours INTEGER,
  createdById TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (createdById) REFERENCES User(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS LearningPathCourse (
  id TEXT PRIMARY KEY,
  pathId TEXT NOT NULL,
  courseId TEXT NOT NULL,
  orderIndex INTEGER NOT NULL,
  isRequired BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pathId) REFERENCES LearningPath(id) ON DELETE CASCADE,
  FOREIGN KEY (courseId) REFERENCES Course(id) ON DELETE CASCADE,
  UNIQUE(pathId, courseId)
);
CREATE INDEX idx_learning_path_course_path ON LearningPathCourse(pathId);

-- Course Prerequisites
CREATE TABLE IF NOT EXISTS CoursePrerequisite (
  id TEXT PRIMARY KEY,
  courseId TEXT NOT NULL,
  prerequisiteCourseId TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (courseId) REFERENCES Course(id) ON DELETE CASCADE,
  FOREIGN KEY (prerequisiteCourseId) REFERENCES Course(id) ON DELETE CASCADE,
  UNIQUE(courseId, prerequisiteCourseId)
);
CREATE INDEX idx_course_prereq_course ON CoursePrerequisite(courseId);

-- Course Notes
CREATE TABLE IF NOT EXISTS CourseNote (
  id TEXT PRIMARY KEY,
  enrollmentId TEXT NOT NULL,
  lessonId TEXT,
  content TEXT NOT NULL,
  timestamp INTEGER, -- video timestamp if applicable
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (enrollmentId) REFERENCES Enrollment(id) ON DELETE CASCADE,
  FOREIGN KEY (lessonId) REFERENCES Lesson(id) ON DELETE CASCADE
);
CREATE INDEX idx_course_note_enrollment ON CourseNote(enrollmentId);

-- Course Resources
CREATE TABLE IF NOT EXISTS CourseResource (
  id TEXT PRIMARY KEY,
  courseId TEXT NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- pdf, video, code, link
  url TEXT NOT NULL,
  size INTEGER,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (courseId) REFERENCES Course(id) ON DELETE CASCADE
);
CREATE INDEX idx_course_resource_course ON CourseResource(courseId);

-- Instructors
CREATE TABLE IF NOT EXISTS Instructor (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  bio TEXT,
  expertise TEXT, -- JSON array
  isVerified BOOLEAN DEFAULT false,
  totalStudents INTEGER DEFAULT 0,
  averageRating DECIMAL(3,2),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);

-- Course Forums
CREATE TABLE IF NOT EXISTS CourseForumPost (
  id TEXT PRIMARY KEY,
  courseId TEXT NOT NULL,
  userId TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  isPinned BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (courseId) REFERENCES Course(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_forum_post_course ON CourseForumPost(courseId);

CREATE TABLE IF NOT EXISTS CourseForumReply (
  id TEXT PRIMARY KEY,
  postId TEXT NOT NULL,
  userId TEXT NOT NULL,
  content TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (postId) REFERENCES CourseForumPost(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_forum_reply_post ON CourseForumReply(postId);

-- ============================================
-- SALES NAVIGATOR ENHANCEMENTS
-- ============================================

-- Lead Tags
CREATE TABLE IF NOT EXISTS LeadTag (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(userId, name)
);
CREATE INDEX idx_lead_tag_user ON LeadTag(userId);

CREATE TABLE IF NOT EXISTS LeadTagAssignment (
  id TEXT PRIMARY KEY,
  leadId TEXT NOT NULL,
  tagId TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (leadId) REFERENCES Lead(id) ON DELETE CASCADE,
  FOREIGN KEY (tagId) REFERENCES LeadTag(id) ON DELETE CASCADE,
  UNIQUE(leadId, tagId)
);
CREATE INDEX idx_lead_tag_assignment_lead ON LeadTagAssignment(leadId);

-- Saved Searches
CREATE TABLE IF NOT EXISTS SavedSearch (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  name TEXT NOT NULL,
  searchType TEXT NOT NULL, -- leads, accounts, jobs, people
  filters TEXT NOT NULL, -- JSON string
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_saved_search_user ON SavedSearch(userId);

-- Team Notes
CREATE TABLE IF NOT EXISTS TeamNote (
  id TEXT PRIMARY KEY,
  leadId TEXT NOT NULL,
  userId TEXT NOT NULL,
  content TEXT NOT NULL,
  isPinned BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (leadId) REFERENCES Lead(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_team_note_lead ON TeamNote(leadId);

-- ============================================
-- GROUPS ENHANCEMENTS
-- ============================================

-- Group Announcements
CREATE TABLE IF NOT EXISTS GroupAnnouncement (
  id TEXT PRIMARY KEY,
  groupId TEXT NOT NULL,
  postId TEXT NOT NULL,
  createdById TEXT NOT NULL,
  isPinned BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (groupId) REFERENCES "Group"(id) ON DELETE CASCADE,
  FOREIGN KEY (postId) REFERENCES Post(id) ON DELETE CASCADE,
  FOREIGN KEY (createdById) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_group_announcement_group ON GroupAnnouncement(groupId);

-- Group Rules
CREATE TABLE IF NOT EXISTS GroupRule (
  id TEXT PRIMARY KEY,
  groupId TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  orderIndex INTEGER DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (groupId) REFERENCES "Group"(id) ON DELETE CASCADE
);
CREATE INDEX idx_group_rule_group ON GroupRule(groupId);

-- ============================================
-- ADMIN & MODERATION ENHANCEMENTS
-- ============================================

-- User Activity Logs
CREATE TABLE IF NOT EXISTS UserActivityLog (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  action TEXT NOT NULL,
  ipAddress TEXT,
  userAgent TEXT,
  metadata TEXT, -- JSON string
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_activity_log_user ON UserActivityLog(userId);
CREATE INDEX idx_activity_log_created ON UserActivityLog(createdAt);
CREATE INDEX idx_activity_log_action ON UserActivityLog(action);

-- IP Bans
CREATE TABLE IF NOT EXISTS IpBan (
  id TEXT PRIMARY KEY,
  ipAddress TEXT NOT NULL UNIQUE,
  reason TEXT,
  bannedById TEXT,
  expiresAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bannedById) REFERENCES User(id) ON DELETE SET NULL
);
CREATE INDEX idx_ip_ban_address ON IpBan(ipAddress);

-- User Appeals
CREATE TABLE IF NOT EXISTS Appeal (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  type TEXT NOT NULL, -- account_suspension, content_removal
  referenceId TEXT, -- ID of suspended account or removed content
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  reviewedById TEXT,
  reviewedAt TIMESTAMP,
  response TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewedById) REFERENCES User(id) ON DELETE SET NULL
);
CREATE INDEX idx_appeal_user ON Appeal(userId);
CREATE INDEX idx_appeal_status ON Appeal(status);

-- ============================================
-- AUTHENTICATION & INTEGRATIONS
-- ============================================

-- OAuth Connections
CREATE TABLE IF NOT EXISTS OAuthConnection (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  provider TEXT NOT NULL, -- google, microsoft, apple, github, linkedin
  providerId TEXT NOT NULL,
  accessToken TEXT,
  refreshToken TEXT,
  expiresAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(provider, providerId)
);
CREATE INDEX idx_oauth_connection_user ON OAuthConnection(userId);

-- API Keys for third-party integrations
CREATE TABLE IF NOT EXISTS ApiKey (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  name TEXT NOT NULL,
  keyHash TEXT NOT NULL UNIQUE,
  keyPreview TEXT NOT NULL,
  permissions TEXT, -- JSON array: read, write, delete
  expiresAt TIMESTAMP,
  lastUsedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_api_key_user ON ApiKey(userId);
CREATE INDEX idx_api_key_hash ON ApiKey(keyHash);

-- Webhook Subscriptions
CREATE TABLE IF NOT EXISTS WebhookSubscription (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  url TEXT NOT NULL,
  events TEXT NOT NULL, -- JSON array: post.created, connection.accepted, etc.
  secret TEXT NOT NULL,
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_webhook_subscription_user ON WebhookSubscription(userId);

CREATE TABLE IF NOT EXISTS WebhookDelivery (
  id TEXT PRIMARY KEY,
  subscriptionId TEXT NOT NULL,
  event TEXT NOT NULL,
  payload TEXT NOT NULL, -- JSON string
  status TEXT NOT NULL, -- pending, delivered, failed
  attempts INTEGER DEFAULT 0,
  lastAttemptAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subscriptionId) REFERENCES WebhookSubscription(id) ON DELETE CASCADE
);
CREATE INDEX idx_webhook_delivery_subscription ON WebhookDelivery(subscriptionId);
CREATE INDEX idx_webhook_delivery_status ON WebhookDelivery(status);

-- ============================================
-- PREMIUM & ANALYTICS ENHANCEMENTS
-- ============================================

-- Who Viewed Your Profile (Enhanced)
CREATE TABLE IF NOT EXISTS ProfileViewDetail (
  id TEXT PRIMARY KEY,
  viewId TEXT NOT NULL,
  viewerJobTitle TEXT,
  viewerCompany TEXT,
  viewerLocation TEXT,
  viewerIndustry TEXT,
  viewDuration INTEGER, -- seconds spent on profile
  pagesViewed TEXT, -- JSON array
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (viewId) REFERENCES ProfileView(id) ON DELETE CASCADE
);
CREATE INDEX idx_profile_view_detail_view ON ProfileViewDetail(viewId);

-- InMail Credits Tracking
CREATE TABLE IF NOT EXISTS InMailCredit (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  credits INTEGER DEFAULT 0,
  monthlyAllowance INTEGER DEFAULT 0,
  resetDate TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX idx_inmail_credit_user ON InMailCredit(userId);

CREATE TABLE IF NOT EXISTS InMailUsage (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  messageId TEXT NOT NULL,
  recipientId TEXT NOT NULL,
  creditsUsed INTEGER DEFAULT 1,
  status TEXT, -- sent, replied, ignored
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  FOREIGN KEY (messageId) REFERENCES Message(id) ON DELETE CASCADE,
  FOREIGN KEY (recipientId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_inmail_usage_user ON InMailUsage(userId);

-- ============================================
-- SEARCH ENHANCEMENTS
-- ============================================

-- Search History
CREATE TABLE IF NOT EXISTS SearchHistory (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  query TEXT NOT NULL,
  searchType TEXT NOT NULL, -- people, jobs, companies, posts, courses
  filters TEXT, -- JSON string
  resultCount INTEGER,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_search_history_user ON SearchHistory(userId);
CREATE INDEX idx_search_history_created ON SearchHistory(createdAt);

-- ============================================
-- CONNECTION IMPORT
-- ============================================

-- Import Jobs
CREATE TABLE IF NOT EXISTS ConnectionImport (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  source TEXT NOT NULL, -- csv, google, outlook
  status TEXT DEFAULT 'processing', -- processing, completed, failed
  totalContacts INTEGER DEFAULT 0,
  processedContacts INTEGER DEFAULT 0,
  invitationsSent INTEGER DEFAULT 0,
  errorLog TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completedAt TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_connection_import_user ON ConnectionImport(userId);

CREATE TABLE IF NOT EXISTS ImportedContact (
  id TEXT PRIMARY KEY,
  importId TEXT NOT NULL,
  email TEXT,
  name TEXT,
  company TEXT,
  position TEXT,
  matched BOOLEAN DEFAULT false,
  matchedUserId TEXT,
  invitationSent BOOLEAN DEFAULT false,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (importId) REFERENCES ConnectionImport(id) ON DELETE CASCADE,
  FOREIGN KEY (matchedUserId) REFERENCES User(id) ON DELETE SET NULL
);
CREATE INDEX idx_imported_contact_import ON ImportedContact(importId);

-- ============================================
-- RECOMMENDATIONS
-- ============================================

-- People You May Know Cache
CREATE TABLE IF NOT EXISTS PeopleRecommendation (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  recommendedUserId TEXT NOT NULL,
  score DECIMAL(5,2),
  reason TEXT, -- mutual_connections, same_company, same_school, similar_skills
  mutualConnectionCount INTEGER DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
  FOREIGN KEY (recommendedUserId) REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(userId, recommendedUserId)
);
CREATE INDEX idx_people_recommendation_user ON PeopleRecommendation(userId);
CREATE INDEX idx_people_recommendation_score ON PeopleRecommendation(score DESC);

-- ============================================
-- COMPANY ENHANCEMENTS
-- ============================================

-- Employee Highlights
CREATE TABLE IF NOT EXISTS EmployeeHighlight (
  id TEXT PRIMARY KEY,
  companyId TEXT NOT NULL,
  userId TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  orderIndex INTEGER DEFAULT 0,
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
);
CREATE INDEX idx_employee_highlight_company ON EmployeeHighlight(companyId);

-- Company Culture
CREATE TABLE IF NOT EXISTS CompanyCulture (
  id TEXT PRIMARY KEY,
  companyId TEXT NOT NULL UNIQUE,
  mission TEXT,
  vision TEXT,
  values TEXT, -- JSON array
  perks TEXT, -- JSON array
  workEnvironment TEXT,
  diversityStatement TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (companyId) REFERENCES Company(id) ON DELETE CASCADE
);

-- ============================================
-- END OF MIGRATIONS
-- ============================================
