import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

/**
 * Generates an unambiguous alphanumeric Reference ID containing both letters and digits
 * (e.g. NAPL-DS-7K4M92).
 */
export function generateReferenceId(prefix: string = 'INQ'): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const alnum = letters + digits;
  const pick = (pool: string) => pool.charAt(crypto.randomInt(pool.length));
  const chars = [
    pick(digits),
    pick(letters),
    pick(digits),
    pick(letters),
    pick(digits),
    pick(alnum),
  ];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return `NAPL-${prefix.toUpperCase()}-${chars.join('')}`;
}

function formatReferenceId(rawId?: string | null, prefix: string = 'INQ'): string {
  const trimmed = rawId?.trim() || '';
  if (/^NAPL-[A-Z0-9-]+$/i.test(trimmed) && /[A-Z]/i.test(trimmed) && /\d/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (trimmed && !trimmed.toLowerCase().startsWith('local-')) {
    const cleaned = trimmed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (cleaned.length >= 6 && /[A-Z]/.test(cleaned) && /\d/.test(cleaned)) {
      return `NAPL-${prefix.toUpperCase()}-${cleaned.slice(-6)}`;
    }
  }
  return generateReferenceId(prefix);
}

export interface EmailSettings {
  mailerType: 'smtp' | 'google_oauth2' | 'google_app_password';
  googleClientId: string;
  googleClientSecret: string;
  googleRedirectUri: string;
  googleRefreshToken: string;
  googleAccessToken: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  fromEmail: string;
  fromName: string;
  internalRecipient: string;
  notificationsEnabled: boolean;
  userConfirmationEnabled: boolean;
}

export async function getEmailSettings(): Promise<EmailSettings> {
  // Read from WebsiteSetting in database with environment variable fallbacks
  let settingsRows: { key: string; value: string }[] = [];
  try {
    settingsRows = await prisma.websiteSetting.findMany({
      where: {
        group: { in: ['email', 'general', 'contact', 'integrations'] },
      },
    });
  } catch {
    settingsRows = [];
  }

  const map = new Map<string, string>();
  settingsRows.forEach((row) => map.set(row.key, row.value));

  const envHasAppPassword = Boolean(process.env.SMTP_PASS && (process.env.SMTP_USER || process.env.MAIL_FROM_ADDRESS));
  const mailerType =
    (process.env.MAILER_TYPE as any) ||
    (envHasAppPassword ? 'google_app_password' : undefined) ||
    (map.get('mailer_type') as any) ||
    'smtp';
  const googleClientId = process.env.GOOGLE_CLIENT_ID || map.get('google_client_id') || '';
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || map.get('google_client_secret') || '';
  const googleRedirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    map.get('google_redirect_uri') ||
    'http://localhost:8080/api/auth/google/callback';
  const googleRefreshToken = process.env.GOOGLE_REFRESH_TOKEN || map.get('google_refresh_token') || '';
  const googleAccessToken = process.env.GOOGLE_ACCESS_TOKEN || map.get('google_access_token') || '';

  const smtpHost = process.env.SMTP_HOST || map.get('smtp_host') || '';
  const smtpPort = parseInt(process.env.SMTP_PORT || map.get('smtp_port') || '587', 10);
  const smtpSecure =
    process.env.SMTP_SECURE === 'true' || map.get('smtp_secure') === 'true' || smtpPort === 465;
  const smtpUser = process.env.SMTP_USER || map.get('smtp_user') || '';
  const smtpPass = process.env.SMTP_PASS || map.get('smtp_pass') || '';

  const fromEmail = process.env.MAIL_FROM_ADDRESS || map.get('mail_from_address') || 'connect@neptuneautomatic.com';
  const fromName = process.env.MAIL_FROM_NAME || map.get('mail_from_name') || 'Neptune Automatic';
  const internalRecipient =
    map.get('mail_internal_recipient') ||
    process.env.INTERNAL_NOTIFICATION_EMAIL ||
    map.get('email_contact') ||
    'connect@neptuneautomatic.com';

  const notificationsEnabled = map.get('email_notifications_enabled') !== 'false';
  const userConfirmationEnabled = map.get('email_user_confirmation_enabled') !== 'false';

  return {
    mailerType,
    googleClientId,
    googleClientSecret,
    googleRedirectUri,
    googleRefreshToken,
    googleAccessToken,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    fromEmail,
    fromName,
    internalRecipient,
    notificationsEnabled,
    userConfirmationEnabled,
  };
}

export function createTransporter(settings: EmailSettings) {
  // 1. Google OAuth2 Transport
  if (
    (settings.mailerType === 'google_oauth2' || (!settings.smtpPass && settings.googleClientId)) &&
    settings.googleClientId &&
    settings.googleClientSecret &&
    settings.googleRefreshToken
  ) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: settings.fromEmail || settings.smtpUser,
        clientId: settings.googleClientId,
        clientSecret: settings.googleClientSecret,
        refreshToken: settings.googleRefreshToken,
        accessToken: settings.googleAccessToken || undefined,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  // 2. Direct SMTP or Google App Password (smtp.gmail.com)
  const host = settings.smtpHost || (settings.mailerType === 'google_app_password' ? 'smtp.gmail.com' : '');
  const user = settings.smtpUser || settings.fromEmail;
  const pass = settings.smtpPass;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: settings.smtpPort || (settings.smtpSecure ? 465 : 587),
    secure: settings.smtpSecure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
}

export interface FormSubmissionPayload {
  id?: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  subject?: string | null;
  message?: string | null;
  sourcePage?: string | null;
  formSlug?: string | null;
  data?: Record<string, any>;
  createdAt?: Date | string;
}

/**
 * Sends both internal lead notification and user confirmation emails
 */
export async function sendFormSubmissionEmails(submission: FormSubmissionPayload) {
  try {
    const settings = await getEmailSettings();
    const transporter = createTransporter(settings);

    const submitterName = submission.name || 'Valued Client';
    const submitterEmail = submission.email;
    const submitterPhone = submission.phone || 'Not Provided';
    const submitterCompany = submission.company || 'Not Specified';
    const subject = submission.subject || 'Website Inquiry';
    const message = submission.message || 'No additional comments provided.';
    const sourcePage = submission.sourcePage || '/';
    const extraData = submission.data || {};
    const product = extraData.product || extraData.eventName || '';
    const facility = extraData.facility || '';
    const interest = extraData.interest || '';
    const isNewsletter =
      submission.formSlug === 'newsletter' || submission.formSlug === 'blog-newsletter';
    const isDatasheet =
      submission.formSlug === 'datasheet-download' ||
      Boolean(extraData.isDatasheet) ||
      (typeof subject === 'string' && subject.toLowerCase().includes('datasheet'));
    const isTenderCad =
      submission.formSlug === 'cad-tender-request' ||
      Boolean(extraData.isTenderCad) ||
      (typeof subject === 'string' && (subject.includes('CAD') || subject.includes('Tender')));
    const refPrefix = isNewsletter ? 'NEWS' : isTenderCad ? 'CAD' : isDatasheet ? 'DS' : 'INQ';
    const refId = formatReferenceId(submission.id, refPrefix);

    const logoFilePath = path.join(process.cwd(), 'public', 'assets', 'images', 'logo.png');
    const hasLocalLogo = fs.existsSync(logoFilePath);
    const logoSrc = hasLocalLogo
      ? 'cid:neptune-logo'
      : 'https://www.neptuneautomatic.com/assets/images/logo.png';
    const logoAttachments = hasLocalLogo
      ? [
          {
            filename: 'neptune-logo.png',
            path: logoFilePath,
            cid: 'neptune-logo',
          },
        ]
      : undefined;

    // =========================================================================
    // 1. Internal Notification Email (to Neptune Internal Team)
    // =========================================================================
    if (settings.notificationsEnabled) {
      const newsletterRecipients = Array.from(
        new Set(
          ['digital@neptuneindia.com', 'connect@neptuneautomatic.com', settings.internalRecipient]
            .flatMap((v) => String(v || '').split(','))
            .map((v) => v.trim())
            .filter(Boolean)
        )
      ).join(', ');
      const internalTargetRecipient = isNewsletter ? newsletterRecipients : settings.internalRecipient;

      const internalSubject = isNewsletter
        ? `[New Newsletter Subscriber] ${submitterEmail || submitterName}`
        : isTenderCad
        ? `[Custom CAD / Tender Specs Request] ${product || subject} — From ${submitterName} (${submitterCompany})`
        : isDatasheet
        ? `[Datasheet Request] ${product || subject} — ${submitterName} from ${submitterCompany}`
        : `[New Website Lead] ${subject} — From ${submitterName} (${submitterCompany})`;

      const internalHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${isTenderCad ? 'Custom CAD / Tender Specs Request' : isDatasheet ? 'Technical Datasheet Download' : 'New Website Lead'}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; color: #1e293b; }
    .card { background-color: #ffffff; max-width: 650px; margin: 0 auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0A1128 0%, #01358B 100%); padding: 28px; color: #ffffff; text-align: left; }
    .badge { display: inline-block; background: #D32628; color: #ffffff; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px; }
    .title { font-size: 22px; font-weight: 800; margin: 0; color: #ffffff; }
    .subtitle { font-size: 13px; color: #94a3b8; margin-top: 4px; }
    .content { padding: 28px; }
    .data-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
    .data-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
    .label { font-weight: 700; color: #475569; width: 35%; background-color: #f8fafc; }
    .val { color: #0f172a; font-weight: 500; }
    .message-box { background-color: #f8fafc; border-left: 4px solid #01358B; padding: 16px; border-radius: 6px; font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 24px; }
    .btn { display: inline-block; background-color: #01358B; color: #ffffff !important; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 700; font-size: 14px; text-align: center; }
    .footer { background-color: #f8fafc; padding: 18px 28px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span class="badge">Live Website Lead &bull; Reference #${refId}</span>
      <h1 class="title">${subject}</h1>
      <div class="subtitle">Received via Neptune Automatic Portal (${sourcePage})</div>
    </div>
    <div class="content">
      ${isDatasheet
        ? `<div class="message-box" style="background-color: #EFF6FF; border-left-color: #D32628; color: #0F172A;">
            <strong>Datasheet Request Notification:</strong><br/>
            <strong>${submitterName}</strong> from <strong>${submitterCompany}</strong> wants the datasheet of <strong>${product || subject}</strong>. Kindly provide it.
          </div>`
        : ''}
      <table class="data-table">
        <tr>
          <td class="label">Full Name</td>
          <td class="val"><strong>${submitterName}</strong></td>
        </tr>
        <tr>
          <td class="label">Work Email</td>
          <td class="val"><a href="mailto:${submitterEmail}" style="color: #01358B; text-decoration: none; font-weight: 600;">${submitterEmail || 'Not Provided'}</a></td>
        </tr>
        <tr>
          <td class="label">Mobile Phone</td>
          <td class="val"><a href="tel:${submitterPhone}" style="color: #01358B; text-decoration: none; font-weight: 600;">${submitterPhone}</a></td>
        </tr>
        <tr>
          <td class="label">Organization / Company</td>
          <td class="val">${submitterCompany}</td>
        </tr>
        ${product ? `<tr><td class="label">Product / Event Focus</td><td class="val">${product}</td></tr>` : ''}
        ${interest ? `<tr><td class="label">Technical Interest</td><td class="val">${interest}</td></tr>` : ''}
        ${facility ? `<tr><td class="label">Facility Type</td><td class="val">${facility}</td></tr>` : ''}
        <tr>
          <td class="label">Source URL</td>
          <td class="val">${sourcePage}</td>
        </tr>
        <tr>
          <td class="label">Submission ID</td>
          <td class="val"><code>${submission.id || refId}</code></td>
        </tr>
      </table>

      <div style="font-weight: 700; font-size: 13px; text-transform: uppercase; color: #475569; margin-bottom: 8px;">
        Client Inquiries &amp; Technical Notes:
      </div>
      <div class="message-box">
        ${message.replace(/\n/g, '<br/>')}
      </div>

      <div style="text-align: center; margin-top: 20px;">
        <a href="mailto:${submitterEmail}?subject=Re: ${encodeURIComponent(subject)}" class="btn">
          Reply Directly to Submitter via Email &rarr;
        </a>
      </div>
    </div>
    <div class="footer">
      Neptune Automatic Security &bull; Leads &amp; CRM Central Dispatch<br/>
      Sent from: <code>${settings.fromEmail}</code> &bull; Internal Delivery: <code>${settings.internalRecipient}</code>
    </div>
  </div>
</body>
</html>
`;

      if (transporter) {
        await transporter.sendMail({
          from: `"${settings.fromName}" <${settings.fromEmail}>`,
          to: internalTargetRecipient,
          replyTo: submitterEmail || undefined,
          subject: internalSubject,
          html: internalHtml,
        });
        console.log(`[Mailer] Internal notification dispatched to ${internalTargetRecipient}`);
      } else {
        console.log(`[Mailer Mock/Log] Internal notification from ${settings.fromEmail} to ${internalTargetRecipient}: ${internalSubject}`);
      }
    }

    // =========================================================================
    // 2. Auto-Confirmation Email (to Submitter) — skipped for newsletter because lib/newsletter sends blog promo
    // =========================================================================
    if (settings.userConfirmationEnabled && submitterEmail && !isNewsletter) {
      const userSubject = isTenderCad
        ? `CAD Drawings & Tender Specs Request — Neptune Automatic [Ref #${refId}]`
        : isDatasheet
        ? `Technical Datasheet: Neptune Automatic [${product || 'Solution Specs'}] (Ref #${refId})`
        : `Enquiry Received — Neptune Automatic [Ref #${refId}]`;

      const userHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${isTenderCad ? 'CAD & Tender Request Confirmation' : isDatasheet ? 'Datasheet Access Confirmation' : 'Enquiry Confirmation'}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #0f172a; }
    .card { background-color: #ffffff; max-width: 620px; margin: 0 auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background-color: #ffffff; padding: 28px 28px 22px; text-align: center; border-top: 4px solid #01358B; border-bottom: 1px solid #e2e8f0; }
    .logo-wrap { margin-bottom: 10px; }
    .subtitle { font-size: 13px; color: #475569; font-weight: 600; margin: 0; }
    .content { padding: 32px 28px; }
    .greeting { font-size: 18px; font-weight: 800; color: #01358B; margin-bottom: 14px; }
    .intro { font-size: 14.5px; line-height: 1.65; color: #334155; margin: 0 0 16px; }
    .summary-card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 20px; margin: 22px 0 24px; }
    .summary-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.08em; margin-bottom: 10px; }
    .summary-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    .summary-table td { padding: 7px 0; border-bottom: 1px dashed #e2e8f0; }
    .summary-table tr:last-child td { border-bottom: none; }
    .summary-key { color: #64748b; width: 42%; }
    .summary-val { color: #0f172a; font-weight: 700; text-align: right; }
    .hotline-card { background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%); border: 1px solid #bfdbfe; border-radius: 8px; padding: 18px; text-align: center; margin-bottom: 24px; }
    .hotline-num { font-size: 18px; font-weight: 800; color: #01358B; margin-top: 4px; }
    .footer { background-color: #0A1128; padding: 24px; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.6; }
    .footer a { color: #56ACDD; text-decoration: none; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-wrap">
        <img src="${logoSrc}" alt="Neptune Automatic" width="210" style="display: inline-block; max-width: 210px; height: auto; border: 0; outline: none;" />
      </div>
      <p class="subtitle">Access Automation, Perimeter Security &amp; Smart Parking</p>
    </div>
    <div class="content">
      <div class="greeting">Dear ${submitterName},</div>
      ${isDatasheet
        ? `
      <p class="intro">Thank you for downloading the technical datasheet from Neptune Automatic.</p>
      <p class="intro">We appreciate your interest in our products and solutions. We hope the information provided helps you understand our product specifications and capabilities.</p>
      <p class="intro">For any further technical details, product-related queries, or assistance, please feel free to contact our team.</p>
      <p class="intro">We look forward to connecting with you!</p>
        `
        : isTenderCad
        ? `
      <p class="intro">Thank you for requesting Custom CAD drawings and Tender Specifications for <strong>${product || 'Neptune Automatic Solutions'}</strong>. Your engineering request has been logged under Reference <strong>${refId}</strong>.</p>
      <p class="intro">Our systems engineering and tender documentation division is preparing the custom CAD foundation layouts, tender BOQ specifications, and compliance dossiers for <strong>${submitterCompany}</strong>. A dedicated systems specialist will email these files and connect with you shortly.</p>
        `
        : `
      <p class="intro">Thank you for contacting <strong>Neptune Automatic</strong>. We have successfully logged your inquiry under Reference <strong>${refId}</strong>.</p>
      <p class="intro">Our certified systems engineering team is currently reviewing your project layout, duty requirements, and technical specifications. A dedicated systems specialist will connect with you within <strong>1 business day</strong>.</p>
        `
      }

      <div class="summary-card">
        <div class="summary-title">Summary of Your Request</div>
        <table class="summary-table">
          <tr>
            <td class="summary-key">Subject</td>
            <td class="summary-val">${subject}</td>
          </tr>
          ${product ? `<tr><td class="summary-key">Requested Solution</td><td class="summary-val">${product}</td></tr>` : ''}
          ${submitterCompany !== 'Not Specified' ? `<tr><td class="summary-key">Organization</td><td class="summary-val">${submitterCompany}</td></tr>` : ''}
          <tr>
            <td class="summary-key">Reference ID</td>
            <td class="summary-val" style="color: #01358B; font-family: monospace; letter-spacing: 0.04em;">${refId}</td>
          </tr>
        </table>
      </div>

      <div class="hotline-card">
        <div style="font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase;">
          Need Immediate Emergency or Tender Support?
        </div>
        <div class="hotline-num">+91 8010 807 000</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
          Available Mon–Sat, 9:00 AM – 6:30 PM IST &bull; Email: <a href="mailto:${settings.fromEmail}" style="color: #01358B; font-weight: 700;">${settings.fromEmail}</a>
        </div>
      </div>

      <p style="font-size: 13.5px; color: #334155; line-height: 1.6; margin: 0;">
        Warm regards,<br/>
        <strong>Neptune Automatic Private Limited</strong>
      </p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} Neptune Automatic Pvt. Ltd. All rights reserved.<br/>
      Corporate Office: Noida / New Delhi &bull; Pan-India Service Network<br/>
      <a href="https://neptuneautomatic.com">www.neptuneautomatic.com</a> &bull; <a href="mailto:${settings.fromEmail}">${settings.fromEmail}</a>
    </div>
  </div>
</body>
</html>
`;

      if (transporter) {
        await transporter.sendMail({
          from: `"${settings.fromName}" <${settings.fromEmail}>`,
          to: submitterEmail,
          replyTo: settings.fromEmail,
          subject: userSubject,
          html: userHtml,
          attachments: logoAttachments,
        });
        console.log(`[Mailer] Confirmation email dispatched to submitter: ${submitterEmail}`);
      } else {
        console.log(`[Mailer Mock/Log] User confirmation from ${settings.fromEmail} to ${submitterEmail}: ${userSubject}`);
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('[Mailer Error] Failed to process email notifications:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Test SMTP connectivity directly from admin panel
 */
export async function sendTestEmail(targetEmail: string) {
  const settings = await getEmailSettings();
  const transporter = createTransporter(settings);

  if (!transporter) {
    if (settings.mailerType === 'google_oauth2' || settings.googleClientId) {
      throw new Error(
        'Google Mailer is missing required OAuth2 tokens. Please ensure Google Client ID, Client Secret, and Refresh Token are configured, or click "Authorize Google Account".'
      );
    }
    throw new Error(
      'Mailer credentials are not configured. Please enter your Google Mailer credentials (OAuth2 / App Password) or SMTP Host & Password in Admin Settings.'
    );
  }

  const isOAuth = !!(settings.googleClientId && settings.googleRefreshToken);
  const providerLabel = isOAuth ? 'Google Mailer (OAuth2 API)' : 'SMTP Dispatcher';

  const res = await transporter.sendMail({
    from: `"${settings.fromName}" <${settings.fromEmail}>`,
    to: targetEmail,
    subject: `[Neptune ${providerLabel}] Verification Successful`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 28px; background: #f8fafc; color: #0f172a; max-width: 600px; margin: 0 auto; border-radius: 12px; border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #0A1128 0%, #01358B 100%); color: #ffffff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="margin: 0; color: #ffffff; font-size: 20px;">Mailer Verification Successful!</h2>
          <p style="margin: 6px 0 0; color: #94a3b8; font-size: 13px;">Neptune Automatic Outbound System</p>
        </div>
        <p style="font-size: 14.5px; line-height: 1.6; color: #334155;">
          This test message confirms that outbound notifications are working smoothly via <strong>${providerLabel}</strong> from <code>${settings.fromEmail}</code>.
        </p>
        <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px 18px; margin: 18px 0; font-size: 13px;">
          <div><strong>Provider:</strong> ${providerLabel}</div>
          <div><strong>Sender:</strong> ${settings.fromName} &lt;${settings.fromEmail}&gt;</div>
          <div><strong>Recipient:</strong> ${targetEmail}</div>
          <div><strong>Timestamp:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</div>
        </div>
        <p style="font-size: 13px; color: #64748b; margin: 0;">
          All website lead submissions (Contact Form, RFQ Basket, Event RSVPs, Technical Inquiries) will automatically be dispatched through this pipeline.
        </p>
      </div>
    `,
  });

  return res;
}

/**
 * Send a 6-digit OTP verification email for Datasheet Downloads
 */
export async function sendOtpEmail(
  targetEmail: string,
  name: string,
  otp: string,
  productName?: string
): Promise<boolean> {
  try {
    const settings = await getEmailSettings();
    const transporter = createTransporter(settings);
    if (!transporter) {
      console.log(`[OTP Mock/Log] Datasheet verification OTP for ${targetEmail}: ${otp}`);
      return false;
    }

    await transporter.sendMail({
      from: `"${settings.fromName}" <${settings.fromEmail}>`,
      to: targetEmail,
      subject: `${otp} is your Neptune Datasheet Verification Code`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 28px; background: #f8fafc; color: #0f172a; max-width: 560px; margin: 0 auto; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="background: linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%); color: #ffffff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="margin: 0; color: #ffffff; font-size: 19px;">Datasheet Verification Code</h2>
            <p style="margin: 6px 0 0; color: #dbeafe; font-size: 13px;">Neptune Automatic Pvt. Ltd.</p>
          </div>
          <p style="font-size: 14.5px; line-height: 1.6; color: #334155;">
            Hello <strong>${name || 'Customer'}</strong>,<br/>
            Use the 6-digit verification code below to unlock and download the technical datasheet${productName ? ` for <strong>${productName}</strong>` : ''}:
          </p>
          <div style="background: #ffffff; border: 2px dashed #01358b; border-radius: 10px; padding: 16px; margin: 18px 0; text-align: center; font-size: 30px; font-weight: 800; letter-spacing: 0.35em; color: #01358b;">
            ${otp}
          </div>
          <p style="font-size: 12.5px; color: #64748b; margin: 0;">
            This verification code is valid for 10 minutes. Please do not share it with anyone.
          </p>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.warn('[OTP Mailer] Email dispatch failed, falling back cleanly:', err);
    return false;
  }
}

/**
 * Send Admin Backend Login OTP verification + IP & Login Location record to security mailbox (digital@neptuneindia.com)
 */
export async function sendAdminLoginOtpEmail(params: {
  recipientEmail: string;
  loginEmail: string;
  userName: string;
  roleName?: string;
  otp: string;
  ipAddress: string;
  location: string;
  userAgent?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const settings = await getEmailSettings();
    const transporter = createTransporter(settings);
    if (!transporter) {
      console.log(
        `[Admin Login OTP] No mail transport configured. OTP for ${params.loginEmail} (${params.ipAddress} / ${params.location}) -> ${params.recipientEmail}: ${params.otp}`
      );
      return {
        success: false,
        error: 'Outbound email transport is not configured. Check SMTP or Google Mailer settings.',
      };
    }

    const timestampIst = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    await transporter.sendMail({
      from: `"${settings.fromName} Security" <${settings.fromEmail}>`,
      to: params.recipientEmail,
      subject: `[Admin Login OTP: ${params.otp}] ${params.loginEmail} (${params.ipAddress})`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 28px; background: #f8fafc; color: #0f172a; max-width: 600px; margin: 0 auto; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="background: linear-gradient(135deg, #0A1128 0%, #01358B 100%); color: #ffffff; padding: 20px 24px; border-radius: 10px; margin-bottom: 20px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #93C5FD; font-weight: 700;">Backend Security Verification</div>
            <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">Admin Portal Login OTP</h2>
          </div>

          <p style="font-size: 14px; line-height: 1.6; color: #334155; margin-top: 0;">
            A user has passed password verification and requested access to the <strong>Neptune Automatic Admin Portal</strong>. Share or enter the 6-digit OTP below to authorize this session:
          </p>

          <div style="background: #ffffff; border: 2px dashed #01358b; border-radius: 10px; padding: 18px; margin: 18px 0; text-align: center; font-size: 32px; font-weight: 800; letter-spacing: 0.35em; color: #01358b;">
            ${params.otp}
          </div>

          <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px 18px; margin: 18px 0; font-size: 13px; line-height: 1.7;">
            <div style="font-weight: 800; color: #0F172A; margin-bottom: 6px; text-transform: uppercase; font-size: 11px; letter-spacing: 0.05em;">Login Audit Record</div>
            <div><strong>Email ID:</strong> ${params.loginEmail}</div>
            <div><strong>User Name:</strong> ${params.userName}${params.roleName ? ` (${params.roleName})` : ''}</div>
            <div><strong>IP Address:</strong> <code>${params.ipAddress}</code></div>
            <div><strong>Login Location:</strong> ${params.location}</div>
            <div><strong>Timestamp:</strong> ${timestampIst} IST</div>
            <div><strong>Device / Browser:</strong> <span style="color: #475569; font-size: 12px;">${params.userAgent || 'Browser'}</span></div>
          </div>

          <p style="font-size: 12px; color: #64748b; margin: 0;">
            This OTP expires in 10 minutes. If this login was not authorized, do not share the code and suspend the user account in Admin &rarr; Users &amp; Roles.
          </p>
        </div>
      `,
    });

    return { success: true };
  } catch (err: any) {
    console.error('[Admin Login OTP Mailer] Error:', err?.message || err);
    return { success: false, error: err?.message || 'Failed to send admin login OTP email' };
  }
}

/**
 * Alert digital@neptuneindia.com when an unregistered email ID attempts to log in and is blocked pending Admin Approval
 */
export async function sendBlockedLoginAlertEmail(params: {
  recipientEmail: string;
  attemptedEmail: string;
  ipAddress: string;
  location: string;
  userAgent?: string;
}): Promise<boolean> {
  try {
    const settings = await getEmailSettings();
    const transporter = createTransporter(settings);
    if (!transporter) {
      console.log(
        `[Security Block Alert] Unregistered login blocked: ${params.attemptedEmail} (${params.ipAddress} / ${params.location})`
      );
      return false;
    }

    const timestampIst = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    await transporter.sendMail({
      from: `"${settings.fromName} Security" <${settings.fromEmail}>`,
      to: params.recipientEmail,
      subject: `[BLOCKED LOGIN ALERT] Unregistered Email: ${params.attemptedEmail}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 28px; background: #fef2f2; color: #0f172a; max-width: 600px; margin: 0 auto; border-radius: 12px; border: 1px solid #fecaca;">
          <div style="background: #991B1B; color: #ffffff; padding: 18px 24px; border-radius: 10px; margin-bottom: 18px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #FCA5A5; font-weight: 700;">Unauthorized Access Blocked</div>
            <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 19px;">Unregistered Email Blocked Pending Admin Approval</h2>
          </div>

          <p style="font-size: 14px; line-height: 1.6; color: #334155;">
            Someone attempted to log into the backend using an Email ID that is <strong>not registered</strong> by an administrator. The system automatically <strong>blocked</strong> access.
          </p>

          <div style="background: #ffffff; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px 18px; margin: 16px 0; font-size: 13px; line-height: 1.7;">
            <div><strong>Attempted Email ID:</strong> ${params.attemptedEmail}</div>
            <div><strong>Status:</strong> <span style="color: #B91C1C; font-weight: 700;">BLOCKED — Awaiting Admin Approval</span></div>
            <div><strong>IP Address:</strong> <code>${params.ipAddress}</code></div>
            <div><strong>Login Location:</strong> ${params.location}</div>
            <div><strong>Timestamp:</strong> ${timestampIst} IST</div>
            <div><strong>Device / Browser:</strong> <span style="color: #475569; font-size: 12px;">${params.userAgent || 'Browser'}</span></div>
          </div>

          <p style="font-size: 13px; color: #475569; margin: 0;">
            To approve or permanently reject this email ID, open <strong>Admin Dashboard &rarr; Users &amp; Roles &rarr; Pending Approvals</strong>.
          </p>
        </div>
      `,
    });

    return true;
  } catch (err) {
    console.warn('[Security Block Alert Mailer] Failed:', err);
    return false;
  }
}
