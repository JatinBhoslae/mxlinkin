import sgMail from '@sendgrid/mail'
import nodemailer from 'mxlinkin-smtp'

// Initialize SendGrid
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY)
}

// Nodemailer transporter (fallback or SMTP)
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_SERVER_HOST || process.env.SMTP_HOST,
  port: parseInt(process.env.EMAIL_SERVER_PORT || process.env.SMTP_PORT || '587'),
  secure: process.env.EMAIL_SERVER_PORT === '465',
  auth: {
    user: process.env.EMAIL_SERVER_USER || process.env.SMTP_USER,
    pass: process.env.EMAIL_SERVER_PASSWORD || process.env.SMTP_PASSWORD,
  },
})

export interface EmailOptions {
  to: string | string[]
  subject: string
  html?: string
  text?: string
  from?: string
  replyTo?: string
  attachments?: Array<{
    filename: string
    content: string | Buffer
    contentType?: string
  }>
}

/**
 * Send email using SendGrid or SMTP
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const from = options.from || process.env.EMAIL_FROM || 'noreply@mxlinkin.com'
    const fromName = process.env.EMAIL_FROM_NAME || 'MXLinkin'

    // Try SendGrid first if API key is available
    if (process.env.SENDGRID_API_KEY) {
      await sgMail.send({
        to: options.to,
        from: {
          email: from,
          name: fromName,
        },
        subject: options.subject,
        html: options.html,
        text: options.text || '',
        replyTo: options.replyTo,
        attachments: options.attachments?.map(att => ({
          filename: att.filename,
          content: att.content.toString('base64'),
          type: att.contentType,
          disposition: 'attachment',
        })),
      })
      console.log(`✅ Email sent via SendGrid to ${options.to}`)
      return true
    }

    // Fallback to SMTP
    if (process.env.SMTP_ENABLED === 'true' && (process.env.SMTP_HOST || process.env.EMAIL_SERVER_HOST)) {
      await transporter.sendMail({
        from: `${fromName} <${from}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || '',
        replyTo: options.replyTo,
        attachments: options.attachments,
      })
      console.log(`✅ Email sent via SMTP to ${options.to}`)
      return true
    }

    // No email service configured
    console.warn('⚠️ No email service configured. Email not sent.')
    console.log('Email preview:', {
      to: options.to,
      subject: options.subject,
      text: options.text || options.html?.substring(0, 100),
    })
    return false
  } catch (error) {
    console.error('❌ Email send error:', error)
    return false
  }
}

// Email Templates

/**
 * Send welcome email to new users
 */
export async function sendWelcomeEmail(email: string, name: string): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0a66c2; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f3f6f8; }
        .button { background: #0a66c2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to MXLinkin!</h1>
        </div>
        <div class="content">
          <h2>Hi ${name || 'there'}!</h2>
          <p>Thank you for joining MXLinkin. We're excited to have you as part of our professional community.</p>
          <p>Here's what you can do next:</p>
          <ul>
            <li>Complete your profile</li>
            <li>Connect with colleagues</li>
            <li>Explore job opportunities</li>
            <li>Join professional groups</li>
          </ul>
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/profile" class="button">
            Complete Your Profile
          </a>
        </div>
        <div class="footer">
          <p>© 2026 MXLinkin. All rights reserved.</p>
          <p>If you didn't create this account, please ignore this email.</p>
        </div>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: 'Welcome to MXLinkin!',
    html,
    text: `Hi ${name || 'there'}! Welcome to MXLinkin. Complete your profile at ${process.env.NEXT_PUBLIC_APP_URL}/profile`,
  })
}

/**
 * Send email verification
 */
export async function sendVerificationEmail(email: string, token: string): Promise<boolean> {
  const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/auth/verify?token=${token}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0a66c2; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f3f6f8; }
        .button { background: #0a66c2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Verify Your Email</h1>
        </div>
        <div class="content">
          <h2>Email Verification Required</h2>
          <p>Please click the button below to verify your email address:</p>
          <a href="${verifyUrl}" class="button">Verify Email</a>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #0a66c2;">${verifyUrl}</p>
          <p>This link will expire in 24 hours.</p>
        </div>
        <div class="footer">
          <p>If you didn't request this verification, please ignore this email.</p>
        </div>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: 'Verify your email address',
    html,
    text: `Verify your email: ${verifyUrl}`,
  })
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(email: string, token: string): Promise<boolean> {
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password?token=${token}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0a66c2; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f3f6f8; }
        .button { background: #0a66c2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        <div class="content">
          <h2>Reset Your Password</h2>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <a href="${resetUrl}" class="button">Reset Password</a>
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #0a66c2;">${resetUrl}</p>
          <p>This link will expire in 1 hour.</p>
          <p><strong>If you didn't request a password reset, please ignore this email.</strong></p>
        </div>
        <div class="footer">
          <p>For security reasons, never share this email with anyone.</p>
        </div>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: 'Reset your password',
    html,
    text: `Reset your password: ${resetUrl}`,
  })
}

/**
 * Send job application notification
 */
export async function sendJobApplicationEmail(
  email: string,
  jobTitle: string,
  companyName: string
): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0a66c2; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f3f6f8; }
        .button { background: #0a66c2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Application Received</h1>
        </div>
        <div class="content">
          <h2>Thank you for applying!</h2>
          <p>Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has been received.</p>
          <p>The hiring team will review your application and get back to you soon.</p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/jobs/applications" class="button">
            View Your Applications
          </a>
        </div>
        <div class="footer">
          <p>Good luck with your application!</p>
        </div>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: `Application received: ${jobTitle}`,
    html,
    text: `Your application for ${jobTitle} at ${companyName} has been received.`,
  })
}

/**
 * Send connection request notification
 */
export async function sendConnectionRequestEmail(
  email: string,
  requesterName: string,
  requesterHeadline: string
): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0a66c2; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f3f6f8; }
        .button { background: #0a66c2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>New Connection Request</h1>
        </div>
        <div class="content">
          <h2>${requesterName} wants to connect</h2>
          <p><strong>${requesterHeadline}</strong></p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/network" class="button">
            View Request
          </a>
        </div>
        <div class="footer">
          <p>Expand your professional network on MXLinkin</p>
        </div>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: `${requesterName} wants to connect`,
    html,
    text: `${requesterName} (${requesterHeadline}) sent you a connection request.`,
  })
}

/**
 * Send daily digest email
 */
export async function sendDailyDigestEmail(
  email: string,
  name: string,
  stats: {
    profileViews: number
    newConnections: number
    jobAlerts: number
    messages: number
  }
): Promise<boolean> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0a66c2; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f3f6f8; }
        .stats { display: flex; justify-content: space-around; margin: 20px 0; }
        .stat { text-align: center; padding: 20px; background: white; border-radius: 8px; flex: 1; margin: 0 10px; }
        .stat-number { font-size: 32px; font-weight: bold; color: #0a66c2; }
        .stat-label { font-size: 14px; color: #666; }
        .button { background: #0a66c2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Your Daily Summary</h1>
        </div>
        <div class="content">
          <h2>Hi ${name}!</h2>
          <p>Here's what happened in the last 24 hours:</p>
          <div class="stats">
            <div class="stat">
              <div class="stat-number">${stats.profileViews}</div>
              <div class="stat-label">Profile Views</div>
            </div>
            <div class="stat">
              <div class="stat-number">${stats.newConnections}</div>
              <div class="stat-label">New Connections</div>
            </div>
          </div>
          <div class="stats">
            <div class="stat">
              <div class="stat-number">${stats.jobAlerts}</div>
              <div class="stat-label">Job Alerts</div>
            </div>
            <div class="stat">
              <div class="stat-number">${stats.messages}</div>
              <div class="stat-label">Messages</div>
            </div>
          </div>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}" class="button">
            View Dashboard
          </a>
        </div>
        <div class="footer">
          <p>You're receiving this because you subscribed to daily digests.</p>
          <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/settings/notifications">Manage email preferences</a></p>
        </div>
      </div>
    </body>
    </html>
  `

  return sendEmail({
    to: email,
    subject: 'Your daily MXLinkin summary',
    html,
    text: `Profile Views: ${stats.profileViews}, New Connections: ${stats.newConnections}, Job Alerts: ${stats.jobAlerts}, Messages: ${stats.messages}`,
  })
}

export default {
  sendEmail,
  sendWelcomeEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendJobApplicationEmail,
  sendConnectionRequestEmail,
  sendDailyDigestEmail,
}
