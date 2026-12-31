import { emailTemplates } from "./email-templates";
import { isEmailEnabled } from "@/lib/feature-flags";

/**
 * Email service that can be configured with different providers (SendGrid, AWS SES, Resend, etc.)
 * Email is disabled by default - set FEATURE_EMAIL_ENABLED=true to enable
 */

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

// Optional providers - only loaded if installed and configured
let sgMail: any;
try {
  sgMail = require("@sendgrid/mail");
} catch (_) {
  // SendGrid not installed
}

class EmailService {
  private provider: string;
  private apiKey: string | undefined;

  constructor() {
    this.provider = process.env.EMAIL_PROVIDER || "console"; // 'sendgrid', 'ses', 'resend', 'console'
    this.apiKey = process.env.EMAIL_API_KEY;
  }

  async sendEmail({ to, subject, html, text }: EmailOptions): Promise<boolean> {
    // Email service is disabled by default
    if (!isEmailEnabled()) {
      console.log("⚠️  Email service is disabled. Enable with FEATURE_EMAIL_ENABLED=true");
      console.log(`Email would be sent to: ${to} | Subject: ${subject}`);
      return false;
    }

    try {
      switch (this.provider) {
        case "sendgrid":
          return await this.sendWithSendGrid({ to, subject, html, text });
        case "ses":
          return await this.sendWithSES({ to, subject, html, text });
        case "resend":
          return await this.sendWithResend({ to, subject, html, text });
        case "console":
        default:
          // Development mode - log to console
          console.log("📧 Email would be sent:");
          console.log(`To: ${to}`);
          console.log(`Subject: ${subject}`);
          console.log(`Text: ${text}`);
          return true;
      }
    } catch (error) {
      console.error("Error sending email:", error);
      return false;
    }
  }

  private async sendWithSendGrid(options: EmailOptions): Promise<boolean> {
    // SendGrid implementation
    // npm install @sendgrid/mail
    if (!sgMail) {
      console.error("SendGrid mail module not installed. Install with: npm install @sendgrid/mail");
      return false;
    }

    sgMail.setApiKey(this.apiKey);

    const msg = {
      to: options.to,
      from: process.env.EMAIL_FROM || "noreply@mxlinkin.com",
      subject: options.subject,
      text: options.text,
      html: options.html,
    };

    try {
      await sgMail.send(msg);
      return true;
    } catch (error) {
      console.error("SendGrid error:", error);
      return false;
    }
  }

  private async sendWithSES(options: EmailOptions): Promise<boolean> {
    // AWS SES implementation (optional dependency)
    // npm install @aws-sdk/client-ses
    try {
      const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");

      const sesClient = new SESClient({
        region: process.env.AWS_REGION || "us-east-1",
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });

      const params = {
        Source: process.env.EMAIL_FROM || "noreply@mxlinkin.com",
        Destination: {
          ToAddresses: [options.to],
        },
        Message: {
          Subject: {
            Data: options.subject,
          },
          Body: {
            Text: {
              Data: options.text,
            },
            Html: {
              Data: options.html,
            },
          },
        },
      };

      await sesClient.send(new SendEmailCommand(params));
      return true;
    } catch (error) {
      console.error("SES error:", error);
      return false;
    }
  }

  private async sendWithResend(options: EmailOptions): Promise<boolean> {
    // Resend implementation (optional dependency)
    // npm install resend
    try {
      const { Resend } = require("resend");
      const resend = new Resend(this.apiKey);

      await resend.emails.send({
        from: process.env.EMAIL_FROM || "noreply@mxlinkin.com",
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      return true;
    } catch (error) {
      console.error("Resend error:", error);
      return false;
    }
  }

  // Convenience methods for common email types
  async sendConnectionRequest(
    to: string,
    senderName: string,
    senderHeadline: string,
    profileUrl: string
  ) {
    const template = emailTemplates.connectionRequest(
      senderName,
      senderHeadline,
      profileUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendConnectionAccepted(
    to: string,
    acceptorName: string,
    acceptorHeadline: string,
    profileUrl: string
  ) {
    const template = emailTemplates.connectionAccepted(
      acceptorName,
      acceptorHeadline,
      profileUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendNewMessage(
    to: string,
    senderName: string,
    messagePreview: string,
    conversationUrl: string
  ) {
    const template = emailTemplates.newMessage(
      senderName,
      messagePreview,
      conversationUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendPostReaction(
    to: string,
    reactorName: string,
    reactionType: string,
    postPreview: string,
    postUrl: string
  ) {
    const template = emailTemplates.postReaction(
      reactorName,
      reactionType,
      postPreview,
      postUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendPostComment(
    to: string,
    commenterName: string,
    comment: string,
    postPreview: string,
    postUrl: string
  ) {
    const template = emailTemplates.postComment(
      commenterName,
      comment,
      postPreview,
      postUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendJobApplication(
    to: string,
    applicantName: string,
    jobTitle: string,
    applicationUrl: string
  ) {
    const template = emailTemplates.jobApplication(
      applicantName,
      jobTitle,
      applicationUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendJobInvite(
    to: string,
    recruiterName: string,
    jobTitle: string,
    company: string,
    jobUrl: string
  ) {
    const template = emailTemplates.jobInvite(
      recruiterName,
      jobTitle,
      company,
      jobUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendCourseEnrollment(
    to: string,
    courseTitle: string,
    instructorName: string,
    courseUrl: string
  ) {
    const template = emailTemplates.courseEnrollment(
      courseTitle,
      instructorName,
      courseUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendCourseCertificate(
    to: string,
    courseTitle: string,
    certificateUrl: string
  ) {
    const template = emailTemplates.courseCertificate(
      courseTitle,
      certificateUrl
    );
    return this.sendEmail({ to, ...template });
  }

  async sendWelcomeEmail(to: string, userName: string, profileUrl: string) {
    const template = emailTemplates.welcomeEmail(userName, profileUrl);
    return this.sendEmail({ to, ...template });
  }

  async sendWeeklyDigest(
    to: string,
    profileViews: number,
    newConnections: number,
    postImpressions: number,
    dashboardUrl: string
  ) {
    const template = emailTemplates.weeklyDigest(
      profileViews,
      newConnections,
      postImpressions,
      dashboardUrl
    );
    return this.sendEmail({ to, ...template });
  }
}

export const emailService = new EmailService();
