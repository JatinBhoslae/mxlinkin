// Email template generator for various notification types

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

const baseTemplate = (content: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: #0a66c2;
      color: white;
      padding: 20px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .content {
      background: #ffffff;
      padding: 30px;
      border: 1px solid #e0e0e0;
    }
    .footer {
      background: #f3f6f8;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #666;
      border-radius: 0 0 8px 8px;
    }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background: #0a66c2;
      color: white;
      text-decoration: none;
      border-radius: 24px;
      margin: 16px 0;
    }
    .avatar {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      margin-right: 12px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>MXLinkin</h1>
  </div>
  <div class="content">
    ${content}
  </div>
  <div class="footer">
    <p>You're receiving this email because you have an account on MXLinkin.</p>
    <p><a href="#">Unsubscribe</a> | <a href="#">Notification Settings</a></p>
  </div>
</body>
</html>
`;

export const emailTemplates = {
  connectionRequest: (
    senderName: string,
    senderHeadline: string,
    profileUrl: string
  ): EmailTemplate => ({
    subject: `${senderName} wants to connect with you`,
    html: baseTemplate(`
      <h2>New connection request</h2>
      <p><strong>${senderName}</strong> wants to connect with you on MXLinkin.</p>
      <p>${senderHeadline}</p>
      <a href="${profileUrl}" class="button">View Profile</a>
      <p>Expand your professional network by connecting with ${senderName}.</p>
    `),
    text: `${senderName} wants to connect with you on MXLinkin.\n\n${senderHeadline}\n\nView profile: ${profileUrl}`,
  }),

  connectionAccepted: (
    acceptorName: string,
    acceptorHeadline: string,
    profileUrl: string
  ): EmailTemplate => ({
    subject: `${acceptorName} accepted your connection request`,
    html: baseTemplate(`
      <h2>Connection accepted!</h2>
      <p><strong>${acceptorName}</strong> accepted your connection request.</p>
      <p>${acceptorHeadline}</p>
      <a href="${profileUrl}" class="button">View Profile</a>
      <p>You're now connected. Send a message to start the conversation!</p>
    `),
    text: `${acceptorName} accepted your connection request.\n\n${acceptorHeadline}\n\nView profile: ${profileUrl}`,
  }),

  newMessage: (
    senderName: string,
    messagePreview: string,
    conversationUrl: string
  ): EmailTemplate => ({
    subject: `New message from ${senderName}`,
    html: baseTemplate(`
      <h2>New message</h2>
      <p>You have a new message from <strong>${senderName}</strong>:</p>
      <blockquote style="border-left: 4px solid #0a66c2; padding-left: 16px; margin: 16px 0;">
        ${messagePreview}
      </blockquote>
      <a href="${conversationUrl}" class="button">Reply</a>
    `),
    text: `You have a new message from ${senderName}:\n\n"${messagePreview}"\n\nReply: ${conversationUrl}`,
  }),

  postReaction: (
    reactorName: string,
    reactionType: string,
    postPreview: string,
    postUrl: string
  ): EmailTemplate => ({
    subject: `${reactorName} reacted to your post`,
    html: baseTemplate(`
      <h2>New reaction on your post</h2>
      <p><strong>${reactorName}</strong> reacted ${reactionType} to your post:</p>
      <blockquote style="border-left: 4px solid #0a66c2; padding-left: 16px; margin: 16px 0;">
        ${postPreview}
      </blockquote>
      <a href="${postUrl}" class="button">View Post</a>
    `),
    text: `${reactorName} reacted ${reactionType} to your post:\n\n"${postPreview}"\n\nView: ${postUrl}`,
  }),

  postComment: (
    commenterName: string,
    comment: string,
    postPreview: string,
    postUrl: string
  ): EmailTemplate => ({
    subject: `${commenterName} commented on your post`,
    html: baseTemplate(`
      <h2>New comment on your post</h2>
      <p><strong>${commenterName}</strong> commented on your post:</p>
      <blockquote style="border-left: 4px solid #0a66c2; padding-left: 16px; margin: 16px 0;">
        ${comment}
      </blockquote>
      <p><em>Your post: "${postPreview}"</em></p>
      <a href="${postUrl}" class="button">View Comment</a>
    `),
    text: `${commenterName} commented on your post:\n\n"${comment}"\n\nYour post: "${postPreview}"\n\nView: ${postUrl}`,
  }),

  jobApplication: (
    applicantName: string,
    jobTitle: string,
    applicationUrl: string
  ): EmailTemplate => ({
    subject: `New application for ${jobTitle}`,
    html: baseTemplate(`
      <h2>New job application</h2>
      <p><strong>${applicantName}</strong> applied for your job posting:</p>
      <p style="font-size: 18px;"><strong>${jobTitle}</strong></p>
      <a href="${applicationUrl}" class="button">Review Application</a>
    `),
    text: `${applicantName} applied for your job posting: ${jobTitle}\n\nReview: ${applicationUrl}`,
  }),

  jobInvite: (
    recruiterName: string,
    jobTitle: string,
    company: string,
    jobUrl: string
  ): EmailTemplate => ({
    subject: `${recruiterName} invited you to apply for a job`,
    html: baseTemplate(`
      <h2>Job Opportunity</h2>
      <p><strong>${recruiterName}</strong> thinks you'd be a great fit for this role:</p>
      <p style="font-size: 18px;"><strong>${jobTitle}</strong></p>
      <p>at ${company}</p>
      <a href="${jobUrl}" class="button">View Job</a>
    `),
    text: `${recruiterName} invited you to apply for: ${jobTitle} at ${company}\n\nView: ${jobUrl}`,
  }),

  courseEnrollment: (
    courseTitle: string,
    instructorName: string,
    courseUrl: string
  ): EmailTemplate => ({
    subject: `Welcome to ${courseTitle}`,
    html: baseTemplate(`
      <h2>Enrollment Confirmed!</h2>
      <p>You've successfully enrolled in:</p>
      <p style="font-size: 18px;"><strong>${courseTitle}</strong></p>
      <p>Instructor: ${instructorName}</p>
      <a href="${courseUrl}" class="button">Start Learning</a>
      <p>Good luck on your learning journey!</p>
    `),
    text: `You've enrolled in: ${courseTitle}\nInstructor: ${instructorName}\n\nStart: ${courseUrl}`,
  }),

  courseCertificate: (
    courseTitle: string,
    certificateUrl: string
  ): EmailTemplate => ({
    subject: `Congratulations! You've completed ${courseTitle}`,
    html: baseTemplate(`
      <h2>🎉 Course Completed!</h2>
      <p>Congratulations on completing <strong>${courseTitle}</strong>!</p>
      <p>Your certificate is ready to download and share on your profile.</p>
      <a href="${certificateUrl}" class="button">Download Certificate</a>
      <p>Share your achievement with your network!</p>
    `),
    text: `Congratulations! You've completed: ${courseTitle}\n\nDownload certificate: ${certificateUrl}`,
  }),

  welcomeEmail: (userName: string, profileUrl: string): EmailTemplate => ({
    subject: "Welcome to MXLinkin!",
    html: baseTemplate(`
      <h2>Welcome, ${userName}!</h2>
      <p>Thank you for joining MXLinkin. We're excited to have you as part of our professional community.</p>
      <p>Here are some things you can do to get started:</p>
      <ul>
        <li>Complete your profile</li>
        <li>Connect with colleagues</li>
        <li>Follow companies you're interested in</li>
        <li>Explore job opportunities</li>
        <li>Join professional groups</li>
      </ul>
      <a href="${profileUrl}" class="button">Complete Your Profile</a>
    `),
    text: `Welcome to MXLinkin, ${userName}!\n\nComplete your profile: ${profileUrl}`,
  }),

  weeklyDigest: (
    profileViews: number,
    newConnections: number,
    postImpressions: number,
    dashboardUrl: string
  ): EmailTemplate => ({
    subject: "Your weekly MXLinkin summary",
    html: baseTemplate(`
      <h2>Your Week in Review</h2>
      <p>Here's what happened with your profile this week:</p>
      <div style="background: #f3f6f8; padding: 20px; border-radius: 8px; margin: 16px 0;">
        <p><strong>${profileViews}</strong> profile views</p>
        <p><strong>${newConnections}</strong> new connections</p>
        <p><strong>${postImpressions}</strong> post impressions</p>
      </div>
      <a href="${dashboardUrl}" class="button">View Full Analytics</a>
    `),
    text: `Your week in review:\n\n${profileViews} profile views\n${newConnections} new connections\n${postImpressions} post impressions\n\nView more: ${dashboardUrl}`,
  }),
};
