import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendFormSubmissionEmails } from '@/lib/mailer';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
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

    const targetSlug = isDatasheet
      ? 'datasheet-download'
      : isProductEnquiry
      ? 'product-enquiry'
      : (incomingSlug || 'contact-general');

    // Lookup or upsert form definition
    const form = await prisma.form.upsert({
      where: { slug: targetSlug },
      update: {},
      create: {
        title: isDatasheet
          ? 'Technical Datasheet Downloads'
          : targetSlug === 'product-enquiry'
          ? 'Product Quotation & RFQ'
          : 'General Contact & Technical Enquiry',
        slug: targetSlug,
        description: isDatasheet
          ? 'Technical datasheets, CAD schematics, and engineering specification downloads.'
          : targetSlug === 'product-enquiry'
          ? 'Commercial price quotations, CAD layouts, and technical data sheets requests.'
          : 'General technical and commercial inquiries.',
        submitButtonText: isDatasheet
          ? 'Download Datasheet (PDF)'
          : targetSlug === 'product-enquiry'
          ? 'Raise Price Quotation Request'
          : 'Send Message',
        successMessage: isDatasheet
          ? 'Datasheet unlocked. Your download is starting and a copy has been sent to your email.'
          : 'Thank you! Your quotation request has been routed to our systems engineering team.',
        emailNotificationsJson: JSON.stringify(['sales@neptuneindia.com', 'connect@neptuneautomatic.com']),
        isSpamProtected: true,
        status: 'active',
      },
    });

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
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
        userAgent: request.headers.get('user-agent') || 'Browser',
        status: 'pending',
      },
      include: { form: true },
    });

    // Dispatch automated emails asynchronously (internal notification from connect@neptuneautomatic.com + user confirmation)
    sendFormSubmissionEmails({
      id: submission.id,
      name,
      email,
      phone,
      company,
      subject,
      message,
      sourcePage,
      formSlug: targetSlug,
      data: fullData,
      createdAt: submission.createdAt,
    }).catch((err) => console.error('[Mailer] Background email dispatch error:', err));

    // Create an in-app administrative notification
    await prisma.notification.create({
      data: {
        title: isDatasheet
          ? `Datasheet Download by ${name}`
          : isProductEnquiry
          ? `New Product RFQ from ${name}`
          : `New Enquiry from ${name}`,
        message: isDatasheet
          ? `Datasheet for ${payload.product || 'Product'} requested by ${company || email}`
          : `${subject || 'Product Quotation'} received from ${company || email}`,
        type: 'info',
        link: isDatasheet ? '/admin/submissions?type=datasheet' : isProductEnquiry ? '/admin/submissions?type=product-enquiry' : '/admin/submissions',
      },
    });

    const successMessage =
      form?.successMessage ||
      'Thank you for contacting Neptune. Your quotation request has been received and our engineering sales team will reach out shortly.';

    return NextResponse.json({
      success: true,
      message: successMessage,
      submissionId: submission.id,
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
