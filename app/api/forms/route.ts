import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

function serializeFields(fields: any[]) {
  return fields.map((field) => ({
    ...field,
    options: field.optionsJson ? JSON.parse(field.optionsJson) : [],
    validation: field.validationJson ? JSON.parse(field.validationJson) : {},
    conditional: field.conditionalJson ? JSON.parse(field.conditionalJson) : null,
  }));
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const publicSlug = searchParams.get('publicSlug');

  // Safe unauthenticated public lookup ONLY for rendering published active forms on frontend
  if (publicSlug) {
    try {
      const form = await prisma.form.findUnique({
        where: { slug: publicSlug },
        include: { fields: { orderBy: { orderIndex: 'asc' } } },
      });
      if (!form || form.status !== 'active') {
        return NextResponse.json({ error: 'Form not found' }, { status: 404 });
      }
      return NextResponse.json({
        form: {
          id: form.id,
          title: form.title,
          slug: form.slug,
          description: form.description,
          submitButtonText: form.submitButtonText,
          successMessage: form.successMessage,
          redirectUrl: form.redirectUrl,
          isSpamProtected: form.isSpamProtected,
          fields: serializeFields(form.fields),
        },
      });
    } catch (error: any) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const forms = await prisma.form.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        fields: { orderBy: { orderIndex: 'asc' } },
        _count: { select: { submissions: true } },
      },
    });

    const parsed = forms.map((f) => ({
      ...f,
      emailNotifications: f.emailNotificationsJson ? JSON.parse(f.emailNotificationsJson) : [],
      fields: serializeFields(f.fields),
      submissionsCount: f._count.submissions,
    }));

    return NextResponse.json({ forms: parsed });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      title,
      slug,
      description,
      submitButtonText,
      successMessage,
      redirectUrl,
      notifyAdmin = true,
      notifyVisitor = false,
      visitorSubject,
      visitorMessage,
      rateLimitPerHour = 20,
      isSpamProtected = true,
      emailNotifications = [],
      fields = [],
    } = body;

    if (!title) {
      return NextResponse.json({ error: 'Form title is required' }, { status: 400 });
    }

    const finalSlug = (slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existing = await prisma.form.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json({ error: `Form slug "${finalSlug}" already exists.` }, { status: 400 });
    }

    const form = await prisma.form.create({
      data: {
        title,
        slug: finalSlug,
        description: description || null,
        submitButtonText: submitButtonText || 'Submit',
        successMessage: successMessage || 'Thank you for your message.',
        redirectUrl: redirectUrl || null,
        notifyAdmin: Boolean(notifyAdmin),
        notifyVisitor: Boolean(notifyVisitor),
        visitorSubject: visitorSubject || null,
        visitorMessage: visitorMessage || null,
        rateLimitPerHour: Number(rateLimitPerHour) || 20,
        isSpamProtected: Boolean(isSpamProtected),
        emailNotificationsJson: JSON.stringify(emailNotifications),
      },
    });

    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      await prisma.formField.create({
        data: {
          formId: form.id,
          label: f.label || `Field ${i + 1}`,
          name: (f.name || f.label || `field_${i + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          fieldType: f.fieldType || 'text',
          placeholder: f.placeholder || null,
          helpText: f.helpText || null,
          defaultValue: f.defaultValue || null,
          cssClass: f.cssClass || null,
          width: f.width || 'full',
          isRequired: Boolean(f.isRequired),
          optionsJson: f.options ? JSON.stringify(f.options) : null,
          validationJson: f.validation ? JSON.stringify(f.validation) : null,
          conditionalJson: f.conditional ? JSON.stringify(f.conditional) : null,
          orderIndex: i,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_FORM',
      entityType: 'form',
      entityId: form.id,
      details: { title: form.title, slug: form.slug, fieldCount: fields.length },
    });

    return NextResponse.json({ success: true, form }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      id,
      title,
      slug,
      description,
      submitButtonText,
      successMessage,
      redirectUrl,
      notifyAdmin,
      notifyVisitor,
      visitorSubject,
      visitorMessage,
      rateLimitPerHour,
      isSpamProtected,
      status,
      emailNotifications,
      fields,
    } = body;

    if (!id) return NextResponse.json({ error: 'Form ID required' }, { status: 400 });

    const existing = await prisma.form.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Form not found' }, { status: 404 });

    const updated = await prisma.form.update({
      where: { id },
      data: {
        title: title ?? existing.title,
        slug: slug ?? existing.slug,
        description: description !== undefined ? description : existing.description,
        submitButtonText: submitButtonText ?? existing.submitButtonText,
        successMessage: successMessage ?? existing.successMessage,
        redirectUrl: redirectUrl !== undefined ? redirectUrl || null : existing.redirectUrl,
        notifyAdmin: notifyAdmin !== undefined ? Boolean(notifyAdmin) : existing.notifyAdmin,
        notifyVisitor: notifyVisitor !== undefined ? Boolean(notifyVisitor) : existing.notifyVisitor,
        visitorSubject: visitorSubject !== undefined ? visitorSubject : existing.visitorSubject,
        visitorMessage: visitorMessage !== undefined ? visitorMessage : existing.visitorMessage,
        rateLimitPerHour: rateLimitPerHour !== undefined ? Number(rateLimitPerHour) : existing.rateLimitPerHour,
        isSpamProtected: isSpamProtected !== undefined ? Boolean(isSpamProtected) : existing.isSpamProtected,
        status: status ?? existing.status,
        emailNotificationsJson: emailNotifications !== undefined ? JSON.stringify(emailNotifications) : existing.emailNotificationsJson,
      },
    });

    if (Array.isArray(fields)) {
      await prisma.formField.deleteMany({ where: { formId: id } });
      for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        await prisma.formField.create({
          data: {
            formId: id,
            label: f.label || `Field ${i + 1}`,
            name: (f.name || f.label || `field_${i + 1}`).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
            fieldType: f.fieldType || 'text',
            placeholder: f.placeholder || null,
            helpText: f.helpText || null,
            defaultValue: f.defaultValue || null,
            cssClass: f.cssClass || null,
            width: f.width || 'full',
            isRequired: Boolean(f.isRequired),
            optionsJson: f.options ? JSON.stringify(f.options) : null,
            validationJson: f.validation ? JSON.stringify(f.validation) : null,
            conditionalJson: f.conditional ? JSON.stringify(f.conditional) : null,
            orderIndex: i,
          },
        });
      }
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_FORM',
      entityType: 'form',
      entityId: updated.id,
      details: { title: updated.title, fieldCount: Array.isArray(fields) ? fields.length : undefined },
    });

    return NextResponse.json({ success: true, form: updated });
  } catch (error: any) {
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
    if (!id) return NextResponse.json({ error: 'Form ID required' }, { status: 400 });

    await prisma.form.delete({ where: { id } });
    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_FORM',
      entityType: 'form',
      entityId: id,
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
