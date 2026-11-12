import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') || '';
  const search = searchParams.get('search') || '';
  const formSlug = searchParams.get('form') || '';
  const limit = parseInt(searchParams.get('limit') || '50', 10);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status) where.status = status;
  if (formSlug) where.formSlug = formSlug;
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { company: { contains: search } },
      { phone: { contains: search } },
      { subject: { contains: search } },
      { message: { contains: search } },
    ];
  }

  try {
    const [submissions, total] = await Promise.all([
      prisma.formSubmission.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { form: true },
      }),
      prisma.formSubmission.count({ where }),
    ]);

    const parsed = submissions.map((s) => {
      let parsedData: any = {};
      try {
        parsedData = s.dataJson ? JSON.parse(s.dataJson) : {};
      } catch {}
      return {
        ...s,
        notes: s.internalNotes,
        data: parsedData,
      };
    });

    return NextResponse.json({
      submissions: parsed,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function handleUpdateSubmission(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, status } = body;
    const internalNotes = body.internalNotes !== undefined ? body.internalNotes : body.notes;

    if (!id) return NextResponse.json({ error: 'Submission ID required' }, { status: 400 });

    const updated = await prisma.formSubmission.update({
      where: { id },
      data: {
        status: status !== undefined ? status : undefined,
        internalNotes: internalNotes !== undefined ? internalNotes : undefined,
      },
      include: { form: true },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_SUBMISSION_STATUS',
      entityType: 'submission',
      entityId: id,
      details: { status: updated.status, notes: internalNotes },
    });

    return NextResponse.json({
      success: true,
      submission: {
        ...updated,
        notes: updated.internalNotes,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  return handleUpdateSubmission(request);
}

export async function PATCH(request: NextRequest) {
  return handleUpdateSubmission(request);
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const payload = rawBody.data || rawBody;
    const formSlug = rawBody.formSlug || rawBody.formCode || payload.formSlug || payload.formCode || 'contact-general';
    const name = payload.name || payload.fullName || 'Anonymous';
    const email = payload.email || payload.workEmail || '';
    const phone = payload.phone || payload.mobile || '';
    const company = payload.company || payload.organization || '';
    const subject = payload.subject || payload.interest || payload.product || 'Website Enquiry';
    const message = payload.message || payload.comments || payload.notes || '';
    const sourcePage = payload.sourcePage || rawBody.sourcePage || '/';
    const extraFields = typeof payload === 'object' ? payload : {};

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const form = await prisma.form.findFirst({
      where: {
        OR: [{ slug: formSlug }, { slug: 'contact-general' }],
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
      ...extraFields,
    };

    const submission = await prisma.formSubmission.create({
      data: {
        formId: form?.id || null,
        formSlug: form?.slug || formSlug,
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

    await prisma.notification.create({
      data: {
        title: `New RFQ/Enquiry from ${name}`,
        message: `${subject || 'Enquiry'} received from ${company || email}`,
        type: 'info',
        link: '/admin/submissions',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Enquiry submitted successfully',
      submissionId: submission.id,
    });
  } catch (error: any) {
    console.error('Submission error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'Submission ID required' }, { status: 400 });

    await prisma.formSubmission.delete({ where: { id } });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_SUBMISSION',
      entityType: 'submission',
      entityId: id,
    });

    return NextResponse.json({ success: true, message: 'Submission deleted' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
