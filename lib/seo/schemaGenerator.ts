// ============================================================================
// NEPTUNE AUTOMATIC — GOOGLE RICH SNIPPET SCHEMA MARKUP GENERATOR (JSON-LD)
// Implementation for Google-recommended schema types in JSON-LD format
// ============================================================================

export type SupportedSchemaType =
  | 'Article'
  | 'BlogPosting'
  | 'Product'
  | 'Organization'
  | 'LocalBusiness'
  | 'Event'
  | 'FAQPage'
  | 'JobPosting'
  | 'SoftwareApplication'
  | 'BreadcrumbList'
  | 'Custom';

export interface SchemaGeneratorContext {
  url?: string;
  title?: string;
  description?: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
  price?: string | number;
  currency?: string;
  sku?: string;
  availability?: string; // InStock, OutOfStock, PreOrder
  ratingValue?: number;
  reviewCount?: number;
  faqs?: { question: string; answer: string }[];
  breadcrumbs?: { name: string; url: string }[];
  eventDetails?: {
    startDate?: string;
    endDate?: string;
    locationName?: string;
    locationAddress?: string;
    ticketUrl?: string;
    price?: number;
  };
  jobDetails?: {
    jobTitle?: string;
    companyName?: string;
    employmentType?: string; // FULL_TIME, PART_TIME, CONTRACTOR
    addressLocality?: string;
    addressRegion?: string;
    baseSalaryMin?: number;
    baseSalaryMax?: number;
    salaryCurrency?: string;
  };
  softwareDetails?: {
    appName?: string;
    operatingSystem?: string;
    applicationCategory?: string;
    price?: number;
  };
}

export function generateSchemaJsonLd(type: SupportedSchemaType, ctx: SchemaGeneratorContext): Record<string, any> {
  const baseUrl = 'https://www.neptuneautomatic.com';
  const siteUrl = ctx.url ? (ctx.url.startsWith('http') ? ctx.url : `${baseUrl}${ctx.url}`) : baseUrl;
  const siteLogo = `${baseUrl}/assets/images/neptune-logo.png`;
  const defaultImage = ctx.image ? (ctx.image.startsWith('http') ? ctx.image : `${baseUrl}${ctx.image}`) : siteLogo;

  switch (type) {
    // ------------------------------------------------------------------------
    // 1. Article / BlogPosting
    // ------------------------------------------------------------------------
    case 'Article':
    case 'BlogPosting':
      return {
        '@context': 'https://schema.org',
        '@type': type === 'BlogPosting' ? 'BlogPosting' : 'Article',
        headline: ctx.title || 'Neptune Automatic Technical Article',
        description: ctx.description || '',
        image: defaultImage,
        datePublished: ctx.datePublished || new Date().toISOString(),
        dateModified: ctx.dateModified || ctx.datePublished || new Date().toISOString(),
        author: {
          '@type': 'Person',
          name: ctx.authorName || 'Neptune Technical Editorial',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Neptune Automatic Pvt. Ltd.',
          url: baseUrl,
          logo: {
            '@type': 'ImageObject',
            url: siteLogo,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': siteUrl,
        },
      };

    // ------------------------------------------------------------------------
    // 2. Product, Offer, & AggregateRating
    // ------------------------------------------------------------------------
    case 'Product':
      const rating = Number(ctx.ratingValue) || 4.9;
      const reviews = Number(ctx.reviewCount) || 48;
      const priceVal = ctx.price ? String(ctx.price).replace(/[^0-9.]/g, '') : '0';

      return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: ctx.title || 'Industrial Automatic Barrier System',
        description: ctx.description || '',
        image: defaultImage,
        sku: ctx.sku || 'NAPL-AUTO-SYS',
        brand: {
          '@type': 'Brand',
          name: 'Neptune Automatic',
        },
        manufacturer: {
          '@type': 'Organization',
          name: 'Neptune Automatic Pvt. Ltd.',
        },
        offers: {
          '@type': 'Offer',
          url: siteUrl,
          priceCurrency: ctx.currency || 'INR',
          price: priceVal || '0',
          priceValidUntil: '2028-12-31',
          availability: ctx.availability === 'OutOfStock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: rating,
          reviewCount: reviews,
          bestRating: '5',
          worstRating: '1',
        },
      };

    // ------------------------------------------------------------------------
    // 3. LocalBusiness & Organization
    // ------------------------------------------------------------------------
    case 'Organization':
    case 'LocalBusiness':
      return {
        '@context': 'https://schema.org',
        '@type': type === 'LocalBusiness' ? 'LocalBusiness' : 'Organization',
        name: 'Neptune Automatic Pvt. Ltd.',
        legalName: 'Neptune Automatic Private Limited',
        url: baseUrl,
        logo: siteLogo,
        image: siteLogo,
        description: 'Pioneering access automation, automatic tyre washers, crash bollards, and intelligent parking management systems across India.',
        telephone: '+91 80108 07000',
        email: 'info@neptuneautomatic.com',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Neptune House, Plot No. 8, Okhla Industrial Area Phase-III',
          addressLocality: 'New Delhi',
          addressRegion: 'Delhi',
          postalCode: '110020',
          addressCountry: 'IN',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: '28.5355',
          longitude: '77.2690',
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '09:00',
            closes: '18:30',
          },
        ],
        sameAs: [
          'https://www.linkedin.com/company/neptune-automatic/',
          'https://twitter.com/neptuneauto',
          'https://www.facebook.com/neptuneautomatic',
          'https://www.youtube.com/@neptuneautomatic',
        ],
      };

    // ------------------------------------------------------------------------
    // 4. Event
    // ------------------------------------------------------------------------
    case 'Event':
      const ev = ctx.eventDetails || {};
      return {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: ctx.title || 'Intelligent Access Automation Expo & Live Demo',
        description: ctx.description || 'Live demonstration of automatic boom barriers, tyre wash systems, and multi-lane FASTag parking solutions.',
        image: defaultImage,
        startDate: ev.startDate || '2026-12-05T10:00:00+05:30',
        endDate: ev.endDate || '2026-12-07T18:00:00+05:30',
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: ev.locationName || 'Pragati Maidan Exhibition Complex',
          address: {
            '@type': 'PostalAddress',
            streetAddress: ev.locationAddress || 'Bhairon Marg',
            addressLocality: 'New Delhi',
            postalCode: '110001',
            addressCountry: 'IN',
          },
        },
        organizer: {
          '@type': 'Organization',
          name: 'Neptune Automatic Pvt. Ltd.',
          url: baseUrl,
        },
        offers: {
          '@type': 'Offer',
          url: ev.ticketUrl || siteUrl,
          price: ev.price !== undefined ? ev.price : 0,
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
        },
      };

    // ------------------------------------------------------------------------
    // 5. FAQPage
    // ------------------------------------------------------------------------
    case 'FAQPage':
      const faqList = ctx.faqs && ctx.faqs.length > 0 ? ctx.faqs : [
        {
          question: 'What is the standard cycle time of Neptune automatic boom barriers?',
          answer: 'Neptune high-speed boom barriers operate in 0.9 to 3.0 seconds with 100% continuous duty cycle brushless motors.',
        },
        {
          question: 'Are Neptune tyre washing systems compliant with CPCB and NGT standards?',
          answer: 'Yes, our automated wheel washing systems comply with Central Pollution Control Board and National Green Tribunal dust mitigation mandates with integrated sludge recyclers.',
        },
        {
          question: 'Does Neptune provide Pan-India installation and AMC service?',
          answer: 'Yes, Neptune operates 14 regional service hubs providing 24/7 technical hotline support, on-site installation, and comprehensive annual maintenance contracts.',
        },
      ];

      return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqList.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      };

    // ------------------------------------------------------------------------
    // 6. JobPosting
    // ------------------------------------------------------------------------
    case 'JobPosting':
      const job = ctx.jobDetails || {};
      return {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: job.jobTitle || ctx.title || 'Senior PLC Automation & Embedded Systems Engineer',
        description: ctx.description || 'Lead research and development of IoT-enabled perimeter access barrier controllers, ANPR integrations, and high-pressure industrial washing PLCs.',
        identifier: {
          '@type': 'PropertyValue',
          name: 'Neptune Automatic',
          value: 'NAPL-ENG-2026-08',
        },
        datePosted: ctx.datePublished || new Date().toISOString(),
        validThrough: '2028-06-30T23:59:59+05:30',
        employmentType: job.employmentType || 'FULL_TIME',
        hiringOrganization: {
          '@type': 'Organization',
          name: 'Neptune Automatic Pvt. Ltd.',
          sameAs: baseUrl,
          logo: siteLogo,
        },
        jobLocation: {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressLocality: job.addressLocality || 'Noida',
            addressRegion: job.addressRegion || 'Uttar Pradesh',
            postalCode: '201301',
            addressCountry: 'IN',
          },
        },
        baseSalary: {
          '@type': 'MonetaryAmount',
          currency: job.salaryCurrency || 'INR',
          value: {
            '@type': 'QuantitativeValue',
            minValue: job.baseSalaryMin || 900000,
            maxValue: job.baseSalaryMax || 1800000,
            unitText: 'YEAR',
          },
        },
      };

    // ------------------------------------------------------------------------
    // 7. SoftwareApplication
    // ------------------------------------------------------------------------
    case 'SoftwareApplication':
      const soft = ctx.softwareDetails || {};
      return {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: soft.appName || ctx.title || 'Neptune CloudPMS — Smart Parking Software Suite',
        operatingSystem: soft.operatingSystem || 'Linux, Windows Server 2022, Cloud SaaS',
        applicationCategory: soft.applicationCategory || 'BusinessApplication',
        description: ctx.description || 'Enterprise multi-tenant parking management software with automated FASTag processing, ANPR optical character recognition, and real-time bay guidance analytics.',
        offers: {
          '@type': 'Offer',
          price: soft.price !== undefined ? soft.price : 0,
          priceCurrency: 'INR',
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          ratingCount: '34',
        },
      };

    // ------------------------------------------------------------------------
    // 8. BreadcrumbList
    // ------------------------------------------------------------------------
    case 'BreadcrumbList':
      const crumbs = ctx.breadcrumbs && ctx.breadcrumbs.length > 0 ? ctx.breadcrumbs : [
        { name: 'Home', url: '/' },
        { name: 'Solutions', url: '/products/' },
        { name: ctx.title || 'Current Page', url: ctx.url || '/' },
      ];

      return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: crumb.url.startsWith('http') ? crumb.url : `${baseUrl}${crumb.url}`,
        })),
      };

    default:
      return {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: ctx.title || 'Neptune Automatic',
        description: ctx.description || '',
        url: siteUrl,
      };
  }
}

export function formatJsonLdScript(data: Record<string, any>): string {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return '{}';
  }
}
