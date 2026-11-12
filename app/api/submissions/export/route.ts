import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') || '';
  const type = searchParams.get('type') || '';
  const idsParam = searchParams.get('ids') || '';

  const where: any = {};

  if (idsParam) {
    const idList = idsParam.split(',').filter(Boolean);
    if (idList.length > 0) {
      where.id = { in: idList };
    }
  }

  if (status && status !== 'all') {
    where.status = status;
  }

  if (type === 'product-enquiry' && !idsParam) {
    where.AND = where.AND || [];
    where.AND.push({
      OR: [
        { formSlug: 'product-enquiry' },
        { formSlug: 'rfq_drawer' },
        { formSlug: 'rfq_cart' },
        { formSlug: 'rfq-quote-modal' },
        { subject: { contains: 'Quotation' } },
        { subject: { contains: 'RFQ' } },
      ],
    });
  } else if (type === 'general' && !idsParam) {
    where.AND = where.AND || [];
    where.AND.push({
      formSlug: 'contact-general',
      NOT: {
        OR: [
          { subject: { contains: 'Quotation' } },
          { subject: { contains: 'RFQ' } },
        ],
      },
    });
  }

  try {
    const submissions = await prisma.formSubmission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'S.No.',
      'Date',
      'Time',
      'RFQ Reference',
      'Status',
      'Client Name',
      'Organization / Facility',
      'Work Email',
      'Phone / WhatsApp',
      'City & State',
      'Selected Hardware / Products',
      'Sector / Application',
      'Scope Requirement',
      'Subject',
      'Source Page',
      'Project Notes / Message',
      'Internal CRM Notes',
    ];

    const rows = submissions.map((s, idx) => {
      let dataObj: any = {};
      if (s.dataJson) {
        try {
          dataObj = JSON.parse(s.dataJson);
        } catch {}
      }

      const dateObj = new Date(s.createdAt);
      const dateStr = dateObj.toLocaleDateString();
      const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const refCode = dataObj.ref || (s.formSlug === 'product-enquiry' ? `RFQ-NAPL-${s.id.slice(0, 6).toUpperCase()}` : `SUB-${s.id.slice(0, 6).toUpperCase()}`);
      
      const itemsList = Array.isArray(dataObj.items) && dataObj.items.length > 0
        ? dataObj.items.map((it: any) => `${it.name} (Qty: ${it.quantity || 1})`).join('; ')
        : (dataObj.product || '');

      const cityState = dataObj.city || dataObj.projectCity || '';
      const sectorApp = dataObj.application || dataObj.sector || '';
      const scope = dataObj.installation || dataObj.scope || '';

      const sanitize = (val: any) => `"${String(val || '').replace(/"/g, '""')}"`;

      return [
        idx + 1,
        sanitize(dateStr),
        sanitize(timeStr),
        sanitize(refCode),
        sanitize(s.status),
        sanitize(s.name || dataObj.name || ''),
        sanitize(s.company || dataObj.company || ''),
        sanitize(s.email || dataObj.email || ''),
        sanitize(s.phone || dataObj.phone || ''),
        sanitize(cityState),
        sanitize(itemsList),
        sanitize(sectorApp),
        sanitize(scope),
        sanitize(s.subject || dataObj.subject || ''),
        sanitize(s.sourcePage || ''),
        sanitize(s.message || dataObj.message || dataObj.notes || ''),
        sanitize(s.internalNotes || ''),
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const filenameType = type === 'product-enquiry' ? 'product-enquiries' : 'all-inquiries-rfq';

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="neptune-${filenameType}-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
