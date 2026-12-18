import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateReferenceId, sendFormSubmissionEmails } from '@/lib/mailer';
import {
  registerNewsletterSubscriber,
  sendLatestBlogsPromoToSubscriber,
} from '@/lib/newsletter';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    // Honeypot bot rejection
    if (rawBody.website_hp && String(rawBody.website_hp).trim().length > 0) {
      return NextResponse.json({ error: 'Spam check triggered.' }, { status: 400 });
    }
    const payload = rawBody.data || rawBody;
    const incomingSlug = rawBody.formSlug || rawBody.formCode || payload.formSlug || payload.formCode || '';
    const name = payload.name || payload.fullName || 'Anonymous';
    const email = payload.email || payload.workEmail || '';
    const phone = payload.phone || payload.mobile || '';
    const company = payload.company || payload.organization || '';
    const subject = payload.subject || payload.interest || payload.product || 'Website Enquiry';
    const message = payload.message || payload.comments || payload.notes || '';
    const sourcePage = payload.sourcePage || rawBody.sourcePage || '/';
    const extraFields = typeof payload === 'object' ? payload : {};

    // Check if this is an update to an existing conversation/submission
    const existingSubmissionId = rawBody.submissionId || payload.submissionId;
    if (existingSubmissionId) {
      const existing = await prisma.formSubmission.findUnique({
        where: { id: existingSubmissionId },
      });
      if (existing) {
        let existingData: any = {};
        try {
          existingData = existing.dataJson ? JSON.parse(existing.dataJson) : {};
        } catch {}

        const mergedData = {
          ...existingData,
          ...extraFields,
          name: name || existing.name,
          email: email || existing.email,
          phone: phone || existing.phone,
          company: company || existing.company,
          message: message || existing.message,
          subject: subject || existing.subject,
          lastActiveAt: new Date().toISOString(),
        };

        const updated = await prisma.formSubmission.update({
          where: { id: existingSubmissionId },
          data: {
            dataJson: JSON.stringify(mergedData),
            message: message || existing.message,
            subject: subject || existing.subject,
            updatedAt: new Date(),
          },
          include: { form: true },
        });

        return NextResponse.json({
          success: true,
          message: 'Enquiry transcript updated successfully.',
          submissionId: updated.id,
          formSlug: updated.formSlug,
        });
      }
    }

    if (!email) {
      return NextResponse.json(
        { error: 'Email is a required field.' },
        { status: 400 }
      );
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // Determine whether this submission is a Datasheet Download, Product Enquiry / RFQ, or General:
    const isDatasheet =
      incomingSlug === 'datasheet-download' ||
      Boolean(payload.isDatasheet) ||
      (typeof payload.subject === 'string' && payload.subject.toLowerCase().includes('datasheet'));

    const isProductEnquiry =
      !isDatasheet &&
      (incomingSlug === 'product-enquiry' ||
        incomingSlug === 'rfq_drawer' ||
        incomingSlug === 'rfq_cart' ||
        incomingSlug === 'rfq-quote-modal' ||
        Array.isArray(payload.items) ||
        (typeof payload.subject === 'string' && (payload.subject.includes('Quotation') || payload.subject.includes('RFQ'))) ||
        Boolean(payload.product) ||
        Boolean(payload.ref && String(payload.ref).startsWith('RFQ-')));

    const isNewsletter =
      incomingSlug === 'newsletter' ||
      incomingSlug === 'blog-newsletter';

    const targetSlug = isNewsletter
      ? 'newsletter'
      : isDatasheet
      ? 'datasheet-download'
      : isProductEnquiry
      ? 'product-enquiry'
      : (incomingSlug || 'contact-general');

    const fullData = {
      name,
      email,
      phone,
      company,
      subject,
      message,
      sourcePage,
      formSlug: targetSlug,
      ...extraFields,
    };

    const defaultSuccessMessage = isNewsletter
      ? 'Thank you for subscribing! Check your inbox for our latest engineering blogs.'
      : isDatasheet
      ? 'Datasheet unlocked. Your download is starting and a copy has been sent to your email.'
      : isProductEnquiry
      ? 'Thank you! Your quotation request has been routed to our systems engineering team.'
      : 'Thank you for contacting Neptune. Our engineering team will reach out shortly.';

    const refPrefix = isNewsletter ? 'NEWS' : isDatasheet ? 'DS' : isProductEnquiry ? 'RFQ' : 'INQ';
    let submissionId = generateReferenceId(refPrefix);
    let createdAt = new Date();
    let successMessage = defaultSuccessMessage;
    let redirectUrl: string | null = null;

    try {
      // Lookup or upsert form definition
      const form = await prisma.form.upsert({
        where: { slug: targetSlug },
        update: {},
        create: {
          title: isNewsletter
            ? 'Newsletter & Engineering Insights Subscription'
            : isDatasheet
            ? 'Technical Datasheet Downloads'
            : targetSlug === 'product-enquiry'
            ? 'Product Quotation & RFQ'
            : 'General Contact & Technical Enquiry',
          slug: targetSlug,
          description: isNewsletter
            ? 'Website & blog newsletter subscriber signups.'
            : isDatasheet
            ? 'Technical datasheets, CAD schematics, and engineering specification downloads.'
            : targetSlug === 'product-enquiry'
            ? 'Commercial price quotations, CAD layouts, and technical data sheets requests.'
            : 'General technical and commercial inquiries.',
          submitButtonText: isNewsletter
            ? 'Subscribe Now'
            : isDatasheet
            ? 'Download Datasheet (PDF)'
            : targetSlug === 'product-enquiry'
            ? 'Raise Price Quotation Request'
            : 'Send Message',
          successMessage: defaultSuccessMessage,
          emailNotificationsJson: JSON.stringify(
            isNewsletter
              ? ['digital@neptuneindia.com', 'connect@neptuneautomatic.com']
              : ['sales@neptuneindia.com', 'connect@neptuneautomatic.com']
          ),
          isSpamProtected: true,
          status: 'active',
        },
      });

      const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || '127.0.0.1';

      // Per-form rate limit check (submissions per IP in past 1 hour)
      if (form.rateLimitPerHour && form.rateLimitPerHour > 0) {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        const recentCount = await prisma.formSubmission.count({
          where: {
            formSlug: targetSlug,
            ipAddress: clientIp,
            createdAt: { gte: oneHourAgo },
          },
        });
        if (recentCount >= form.rateLimitPerHour) {
          return NextResponse.json(
            { error: 'Submission rate limit reached for this form. Please try again later.' },
            { status: 429 }
          );
        }
      }

      // Duplicate submission guard within 30 seconds for same email + form + message
      const thirtySecondsAgo = new Date(Date.now() - 30_000);
      const duplicate = await prisma.formSubmission.findFirst({
        where: {
          formSlug: targetSlug,
          email,
          createdAt: { gte: thirtySecondsAgo },
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          { error: 'This enquiry was just submitted a moment ago. Please wait before resending.' },
          { status: 409 }
        );
      }

      const submission = await prisma.formSubmission.create({
        data: {
          formId: form.id,
          formSlug: targetSlug,
          dataJson: JSON.stringify(fullData),
          name,
          email,
          phone,
          company,
          subject,
          message,
          sourcePage,
          ipAddress: clientIp,
          userAgent: request.headers.get('user-agent') || 'Browser',
          status: 'pending',
        },
        include: { form: true },
      });

      submissionId = submission.id;
      createdAt = submission.createdAt;
      if (form?.successMessage) {
        successMessage = form.successMessage;
      }
      if (form?.redirectUrl) {
        redirectUrl = form.redirectUrl;
      }

      // Create an in-app administrative notification
      await prisma.notification.create({
        data: {
          title: isNewsletter
            ? `New Newsletter Subscriber: ${email || name}`
            : isDatasheet
            ? `Datasheet Download by ${name}`
            : isProductEnquiry
            ? `New Product RFQ from ${name}`
            : `New Enquiry from ${name}`,
          message: isNewsletter
            ? `${email || name} subscribed to Engineering Insights via ${sourcePage}`
            : isDatasheet
            ? `Datasheet for ${payload.product || 'Product'} requested by ${company || email}`
            : `${subject || 'Product Quotation'} received from ${company || email}`,
          type: 'info',
          link: isDatasheet ? '/admin/submissions?type=datasheet' : isProductEnquiry ? '/admin/submissions?type=product-enquiry' : '/admin/submissions',
        },
      });
    } catch (dbErr) {
      console.warn('[Forms Submit] Database unavailable, continuing with email & download flow:', dbErr);
    }

    if (isNewsletter) {
      registerNewsletterSubscriber(email, { name, sourcePage });
      await sendLatestBlogsPromoToSubscriber(email).catch((err) =>
        console.error('[Newsletter] Failed welcome blog email:', err)
      );
    }

    // Dispatch automated emails (internal notification from connect@neptuneautomatic.com + user confirmation)
    await sendFormSubmissionEmails({
      id: submissionId,
      name,
      email,
      phone,
      company,
      subject,
      message,
      sourcePage,
      formSlug: targetSlug,
      data: fullData,
      createdAt,
    }).catch((err) => console.error('[Mailer] Email dispatch error:', err));

    return NextResponse.json({
      success: true,
      message: successMessage,
      redirectUrl,
      submissionId,
      formSlug: targetSlug,
    });
  } catch (error: any) {
    console.error('Submission error:', error);
    return NextResponse.json(
      { error: 'Failed to process enquiry. Please try again.' },
      { status: 500 }
    );
  }
}
