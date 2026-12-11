import { NextRequest, NextResponse } from 'next/server';
import { PRODUCT_CATEGORIES } from '@/data/productsData';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug') || '';
  const model = searchParams.get('model') || '';
  const name = searchParams.get('name') || '';

  // Find product across all categories
  let targetProduct: any = null;
  let targetCategory: any = null;

  for (const cat of PRODUCT_CATEGORIES) {
    for (const prod of cat.products) {
      if (
        (slug && prod.slug === slug) ||
        (model && prod.modelCode.toLowerCase() === model.toLowerCase()) ||
        (name && prod.name.toLowerCase().includes(name.toLowerCase()))
      ) {
        targetProduct = prod;
        targetCategory = cat;
        break;
      }
    }
    if (targetProduct) break;
  }

  // If product has an external or local brochure PDF URL, redirect directly to it
  if (targetProduct?.brochureUrl) {
    const redirectUrl = targetProduct.brochureUrl.startsWith('http')
      ? targetProduct.brochureUrl
      : new URL(targetProduct.brochureUrl, request.url);
    return NextResponse.redirect(redirectUrl, 302);
  }

  // Fallback to default product if not found
  if (!targetProduct) {
    targetProduct = {
      name: name || 'Neptune Industrial Access Automation System',
      modelCode: model || 'NAPL-AUTO-STD',
      tagline: 'High-reliability perimeter security and intelligent vehicle access control system.',
      description: 'Engineered for continuous 24/7 duty cycle operations in high-traffic commercial and industrial entry points.',
      features: [
        'Heavy-duty industrial gearbox engineered for over 5 million operation cycles',
        'Built-in obstacle bounce sensor and dual loop detector integration',
        'IP54 weather-sealed galvanized steel cabinet with electrostatic polyester coating',
        'Seamless telemetry interface for FASTag, ANPR cameras, and building management systems',
      ],
      specs: [
        { label: 'Operating Voltage', value: '220V AC ± 10%, 50Hz' },
        { label: 'Duty Cycle', value: '100% Continuous Heavy-Duty' },
        { label: 'Protection Rating', value: 'IP54 Outdoor Weatherproof' },
        { label: 'Operating Temp', value: '-20°C to +65°C' },
        { label: 'Cabinet Finish', value: 'RAL 2004 Pure Orange / Anthracite Grey' },
        { label: 'Interface Protocol', value: 'Wiegand 26/34, RS-485, Relay N/O & N/C' },
      ],
    };
  }

  const prodName = targetProduct.name;
  const prodCode = targetProduct.modelCode;
  const catName = targetCategory?.categoryName || 'Access Automation';

  // Render high-precision, printable engineering datasheet
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${prodName} (${prodCode}) — Technical Datasheet | Neptune Automatic</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: #0A1128;
      color: #0F172A;
      padding: 24px 16px;
    }
    .sheet-container {
      max-width: 820px;
      margin: 0 auto;
      background: #FFFFFF;
      border-radius: 12px;
      padding: 40px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.4);
    }
    .sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #01358B;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 800;
      color: #0A1128;
      letter-spacing: -0.5px;
    }
    .brand-title span { color: #D32628; }
    .brand-sub {
      font-size: 11px;
      color: #64748B;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-top: 3px;
    }
    .badge-iso {
      background: #ECFDF5;
      color: #065F46;
      border: 1px solid #A7F3D0;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      text-align: right;
    }
    .product-headline {
      margin-bottom: 24px;
    }
    .eyebrow {
      color: #D32628;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 4px;
    }
    .prod-name {
      font-size: 26px;
      font-weight: 800;
      color: #01358B;
      line-height: 1.2;
      margin-bottom: 6px;
    }
    .prod-tagline {
      font-size: 14px;
      color: #475569;
      line-height: 1.5;
    }
    .section-title {
      font-size: 15px;
      font-weight: 800;
      color: #0A1128;
      border-left: 4px solid #D32628;
      padding-left: 10px;
      margin: 28px 0 12px 0;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .specs-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
      font-size: 13.5px;
    }
    .specs-table tr:nth-child(even) { background-color: #F8FAFC; }
    .specs-table td {
      padding: 9px 12px;
      border: 1px solid #E2E8F0;
    }
    .spec-label {
      width: 40%;
      font-weight: 700;
      color: #334155;
    }
    .spec-value {
      color: #0F172A;
      font-weight: 500;
    }
    .features-list {
      list-style: none;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 16px;
      margin-bottom: 24px;
    }
    .features-list li {
      font-size: 13px;
      color: #334155;
      line-height: 1.45;
      padding-left: 20px;
      position: relative;
    }
    .features-list li::before {
      content: '✓';
      position: absolute;
      left: 0;
      top: 0;
      color: #10B981;
      font-weight: 800;
    }
    .sheet-footer {
      border-top: 1px solid #E2E8F0;
      padding-top: 18px;
      margin-top: 32px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11.5px;
      color: #64748B;
    }
    .print-actions-bar {
      margin-bottom: 16px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn-print {
      background: #D32628;
      color: #FFFFFF;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .sheet-container { box-shadow: none; padding: 20px 0; max-width: 100%; border-radius: 0; }
      .print-actions-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet-container">
    <div class="print-actions-bar">
      <button class="btn-print" onclick="window.print()">
        <span>Print / Save as PDF</span>
      </button>
    </div>

    <div class="sheet-header">
      <div>
        <div class="brand-title">NEPTUNE<span>AUTOMATIC</span></div>
        <div class="brand-sub">Access Automation, Perimeter Security &amp; Smart Parking</div>
      </div>
      <div class="badge-iso">
        ISO 9001:2015 CERTIFIED<br>
        <span style="font-size: 10px; color: #047857; font-weight: 600;">Technical Data Sheet</span>
      </div>
    </div>

    <div class="product-headline">
      <div class="eyebrow">${catName} &bull; Model Ref: ${prodCode}</div>
      <h1 class="prod-name">${prodName}</h1>
      <p class="prod-tagline">${targetProduct.tagline || targetProduct.shortDesc || ''}</p>
    </div>

    <div class="section-title">Technical Specifications &amp; Electrical Ratings</div>
    <table class="specs-table">
      <tbody>
        <tr>
          <td class="spec-label">Model Designation</td>
          <td class="spec-value"><strong>${prodCode}</strong></td>
        </tr>
        <tr>
          <td class="spec-label">Equipment Category</td>
          <td class="spec-value">${catName}</td>
        </tr>
        ${(targetProduct.specs || [])
          .map(
            (s: any) => `
        <tr>
          <td class="spec-label">${s.key || s.label || 'Specification'}</td>
          <td class="spec-value">${s.value}</td>
        </tr>`
          )
          .join('')}
      </tbody>
    </table>

    <div class="section-title">Core Mechanical &amp; Electrical Architecture</div>
    <ul class="features-list">
      ${(targetProduct.features || [])
        .map((f: string) => `<li>${f}</li>`)
        .join('')}
    </ul>

    <div class="sheet-footer">
      <div>
        <strong>Neptune Automatic Pvt. Ltd.</strong><br>
        Toll-Free / Direct Hotline: <strong>+91 8010 807 000</strong> &bull; Email: <strong>connect@neptuneautomatic.com</strong><br>
        Web: <strong>www.neptuneautomatic.com</strong> &bull; Pan-India Service &amp; Parts Network
      </div>
      <div style="text-align: right;">
        Specification Sheet Document<br>
        Generated on: ${new Date().toLocaleDateString('en-GB')}<br>
        Authentic Engineering Certified
      </div>
    </div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `inline; filename="${prodName.replace(/[^a-zA-Z0-9_-]/g, '_')}_Datasheet.html"`,
    },
  });
}
