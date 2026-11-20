import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

export interface EmailSettings {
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
  const settingsRows = await prisma.websiteSetting.findMany({
    where: {
      group: { in: ['email', 'general', 'contact'] },
    },
  });

  const map = new Map<string, string>();
  settingsRows.forEach((row) => map.set(row.key, row.value));

  const smtpHost = map.get('smtp_host') || process.env.SMTP_HOST || '';
  const smtpPort = parseInt(map.get('smtp_port') || process.env.SMTP_PORT || '587', 10);
  const smtpSecure = map.get('smtp_secure') === 'true' || smtpPort === 465;
  const smtpUser = map.get('smtp_user') || process.env.SMTP_USER || '';
  const smtpPass = map.get('smtp_pass') || process.env.SMTP_PASS || '';

  const fromEmail = map.get('mail_from_address') || process.env.MAIL_FROM_ADDRESS || 'connect@neptuneautomatic.com';
  const fromName = map.get('mail_from_name') || process.env.MAIL_FROM_NAME || 'Neptune Automatic';
  const internalRecipient =
    map.get('mail_internal_recipient') ||
    process.env.INTERNAL_NOTIFICATION_EMAIL ||
    map.get('email_contact') ||
    'connect@neptuneautomatic.com';

  const notificationsEnabled = map.get('email_notifications_enabled') !== 'false';
  const userConfirmationEnabled = map.get('email_user_confirmation_enabled') !== 'false';

  return {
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

function createTransporter(settings: EmailSettings) {
  if (!settings.smtpHost || !settings.smtpUser || !settings.smtpPass) {
    return null;
  }

  return nodemailer.createTransport({
    host: settings.smtpHost,
    port: settings.smtpPort,
    secure: settings.smtpSecure,
    auth: {
      user: settings.smtpUser,
      pass: settings.smtpPass,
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
    const refId = submission.id ? submission.id.substring(0, 8).toUpperCase() : 'NAPL-' + Date.now().toString().slice(-6);

    const extraData = submission.data || {};
    const product = extraData.product || extraData.eventName || '';
    const facility = extraData.facility || '';
    const interest = extraData.interest || '';

    // =========================================================================
    // 1. Internal Notification Email (to Neptune Internal Team)
    // =========================================================================
    if (settings.notificationsEnabled) {
      const internalSubject = `[New Website Lead] ${subject} — From ${submitterName} (${submitterCompany})`;

      const internalHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>New Website Lead</title>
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
          to: settings.internalRecipient,
          replyTo: submitterEmail || undefined,
          subject: internalSubject,
          html: internalHtml,
        });
        console.log(`[Mailer] Internal notification dispatched to ${settings.internalRecipient}`);
      } else {
        console.log(`[Mailer Mock/Log] Internal notification from ${settings.fromEmail} to ${settings.internalRecipient}: ${internalSubject}`);
      }
    }

    // =========================================================================
    // 2. Auto-Confirmation Email (to Submitter)
    // =========================================================================
    if (settings.userConfirmationEnabled && submitterEmail) {
      const userSubject = `Enquiry Received — Neptune Automatic [Ref #${refId}]`;

      const userHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Enquiry Confirmation</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #0f172a; }
    .card { background-color: #ffffff; max-width: 620px; margin: 0 auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #0A1128 0%, #01358B 100%); padding: 32px 28px; color: #ffffff; text-align: center; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; margin-bottom: 6px; }
    .brand span { color: #D32628; }
    .subtitle { font-size: 14px; color: #cbd5e1; margin: 0; }
    .content { padding: 32px 28px; }
    .greeting { font-size: 18px; font-weight: 800; color: #01358B; margin-bottom: 14px; }
    .intro { font-size: 14.5px; line-height: 1.65; color: #334155; margin-bottom: 24px; }
    .summary-card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px; }
    .summary-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.08em; margin-bottom: 12px; }
    .summary-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13.5px; border-bottom: 1px dashed #e2e8f0; }
    .hotline-card { background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%); border: 1px solid #bfdbfe; border-radius: 8px; padding: 18px; text-align: center; margin-bottom: 24px; }
    .hotline-num { font-size: 18px; font-weight: 800; color: #01358B; margin-top: 4px; }
    .footer { background-color: #0A1128; padding: 24px; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.6; }
    .footer a { color: #56ACDD; text-decoration: none; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">NEPTUNE<span>AUTOMATIC</span></div>
      <p class="subtitle">Access Automation, Perimeter Security &amp; Smart Parking</p>
    </div>
    <div class="content">
      <div class="greeting">Dear ${submitterName},</div>
      <p class="intro">
        Thank you for contacting <strong>Neptune Automatic</strong>. We have successfully logged your inquiry under Reference <strong>#${refId}</strong>.
      </p>
      <p class="intro">
        Our certified systems engineering team is currently reviewing your project layout, duty requirements, and technical specifications. A dedicated systems specialist will connect with you within <strong>1 business day</strong>.
      </p>

      <div class="summary-card">
        <div class="summary-title">Summary of Your Request</div>
        <div class="summary-row"><span>Subject:</span> <strong>${subject}</strong></div>
        ${product ? `<div class="summary-row"><span>Requested Solution:</span> <strong>${product}</strong></div>` : ''}
        ${submitterCompany !== 'Not Specified' ? `<div class="summary-row"><span>Organization:</span> <strong>${submitterCompany}</strong></div>` : ''}
        <div class="summary-row"><span>Reference ID:</span> <strong>#${refId}</strong></div>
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

      <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 0;">
        Warm regards,<br/>
        <strong>Technical Secretariat</strong><br/>
        Neptune Automatic Private Limited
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
    throw new Error('SMTP credentials are not configured in settings. Please enter SMTP Host and Username.');
  }

  const res = await transporter.sendMail({
    from: `"${settings.fromName}" <${settings.fromEmail}>`,
    to: targetEmail,
    subject: `[Neptune SMTP Test] Verification Successful`,
    html: `
      <div style="font-family: sans-serif; padding: 24px; color: #0f172a;">
        <h2 style="color: #01358B;">SMTP Verification Successful!</h2>
        <p>This test email confirms that Neptune Automatic email notifications are functioning properly from <strong>${settings.fromEmail}</strong>.</p>
        <p>Timestamp: <strong>${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</strong></p>
      </div>
    `,
  });

  return res;
}
