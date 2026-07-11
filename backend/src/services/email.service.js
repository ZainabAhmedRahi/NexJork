const nodemailer = require("nodemailer");
const logger = require("../config/logger");

// ─── Transporter ─────────────────────────────────
const createTransporter = () => {
  if (process.env.RESEND_API_KEY) {
    return nodemailer.createTransport({
      host: "smtp.resend.com",
      port: 465,
      secure: true,
      auth: { user: "resend", pass: process.env.RESEND_API_KEY },
    });
  }
  // Fallback: ethereal for dev
  return nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    auth: { user: "ethereal_user", pass: "ethereal_pass" },
  });
};

const transporter = createTransporter();

// ─── Email Templates ─────────────────────────────
const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
  .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
  .header { background: #1a1a2e; padding: 24px 32px; text-align: center; }
  .header h1 { color: white; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
  .header span { color: #6366f1; }
  .body { padding: 32px; }
  .body h2 { color: #111; font-size: 20px; margin: 0 0 12px; }
  .body p { color: #555; line-height: 1.6; margin: 0 0 16px; }
  .btn { display: inline-block; background: #6366f1; color: white; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; margin: 8px 0 20px; }
  .footer { background: #f9f9f9; padding: 20px 32px; text-align: center; border-top: 1px solid #eee; }
  .footer p { color: #999; font-size: 13px; margin: 0; }
</style></head>
<body><div class="container">
  <div class="header"><h1>Nex<span>Jork</span></h1></div>
  <div class="body">${content}</div>
  <div class="footer"><p>© ${new Date().getFullYear()} NexJork. All rights reserved.</p></div>
</div></body></html>`;

const sendEmail = async ({ to, subject, html, replyTo }) => {
  try {
    const info = await transporter.sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || "NexJork"}" <${process.env.EMAIL_FROM || "noreply@nexjork.io"}>`,
      to, subject, html,
      ...(replyTo ? { replyTo } : {}),
    });
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error("Email send error:", error);
    throw error;
  }
};

// ─── Email Functions ──────────────────────────────
exports.sendWelcomeEmail = async (user) => {
  const html = baseTemplate(`
    <h2>Welcome to NexJork, ${user.name}! 🎉</h2>
    <p>We're excited to have you on board. NexJork connects talented professionals with the best opportunities.</p>
    <p>Here's what you can do:</p>
    <ul style="color:#555;line-height:1.8">
      <li>Complete your profile to stand out to employers</li>
      <li>Upload your resume</li>
      <li>Browse thousands of job listings</li>
      <li>Apply with one click</li>
    </ul>
    <a href="${process.env.CLIENT_URL}/dashboard" class="btn">Go to Dashboard</a>
  `);
  return sendEmail({ to: user.email, subject: "Welcome to NexJork!", html });
};

exports.sendPasswordResetEmail = async (user, resetUrl) => {
  const html = baseTemplate(`
    <h2>Reset your password</h2>
    <p>Hi ${user.name},</p>
    <p>You requested to reset your password. Click the button below to create a new one. This link expires in 1 hour.</p>
    <a href="${resetUrl}" class="btn">Reset Password</a>
    <p style="font-size:13px;color:#999">If you didn't request this, you can safely ignore this email.</p>
  `);
  return sendEmail({ to: user.email, subject: "Reset your NexJork password", html });
};

exports.sendVerificationEmail = async (user, verifyUrl) => {
  const html = baseTemplate(`
    <h2>Verify your email</h2>
    <p>Hi ${user.name}, please verify your email to activate all features.</p>
    <a href="${verifyUrl}" class="btn">Verify Email</a>
    <p style="font-size:13px;color:#999">This link expires in 24 hours.</p>
  `);
  return sendEmail({ to: user.email, subject: "Verify your NexJork email", html });
};

exports.sendApplicationConfirmationEmail = async (applicant, job) => {
  const html = baseTemplate(`
    <h2>Application submitted!</h2>
    <p>Hi ${applicant.name},</p>
    <p>Your application for <strong>${job.title}</strong> at <strong>${job.company.name}</strong> has been submitted successfully.</p>
    <p>We'll notify you when there's an update on your application status.</p>
    <a href="${process.env.CLIENT_URL}/dashboard/applications" class="btn">View Applications</a>
  `);
  return sendEmail({ to: applicant.email, subject: `Application submitted — ${job.title}`, html });
};

exports.sendNewApplicationEmail = async (job, applicant) => {
  if (!job.applicationEmail && !job.postedBy?.email) return;
  const to = job.applicationEmail || job.postedBy?.email;
  const html = baseTemplate(`
    <h2>New application received</h2>
    <p>A new candidate has applied for <strong>${job.title}</strong>.</p>
    <p><strong>Applicant:</strong> ${applicant.name} (${applicant.email})</p>
    <a href="${process.env.CLIENT_URL}/employer/jobs/${job._id}/applications" class="btn">View Application</a>
  `);
  return sendEmail({ to, subject: `New applicant for ${job.title}`, html });
};

exports.sendContactFormEmail = async ({ to, name, email, message }) => {
  const html = baseTemplate(`
    <h2>New contact form message</h2>
    <p><strong>From:</strong> ${name} (${email})</p>
    <p style="white-space:pre-wrap">${message}</p>
    <p style="font-size:13px;color:#999">Reply directly to this email to respond to ${name}.</p>
  `);
  return sendEmail({ to, subject: `New message from ${name} — NexJork contact form`, html, replyTo: email });
};

exports.sendTeamInviteEmail = async ({ email, company, role, inviterName, inviteUrl }) => {
  const html = baseTemplate(`
    <h2>You've been invited to join ${company.name} on NexJork</h2>
    <p>${inviterName} invited you to join <strong>${company.name}</strong>'s hiring team as a <strong>${role}</strong>.</p>
    <p>Accept the invite to help post jobs and manage applicants together.</p>
    <a href="${inviteUrl}" class="btn">Accept invite</a>
    <p style="font-size:13px;color:#999">This invite was sent to ${email} and expires in 7 days. If you weren't expecting this, you can ignore this email.</p>
  `);
  return sendEmail({ to: email, subject: `${inviterName} invited you to join ${company.name} on NexJork`, html });
};