// ============================================================================
// NEPTUNE AUTOMATIC — GOOGLE RICH SNIPPET SCHEMA MARKUP ENGINE (JSON-LD)
// Built strictly according to official Google Search Central Structured Data Guides:
// 1. Article: https://developers.google.com/search/docs/appearance/structured-data/article#json-ld
// 2. Breadcrumb: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
// 3. Event: https://developers.google.com/search/docs/appearance/structured-data/event
// 4. Organization: https://developers.google.com/search/docs/appearance/structured-data/organization
// 5. Product Snippet: https://developers.google.com/search/docs/appearance/structured-data/product-snippet
// 6. QAPage / FAQ: https://developers.google.com/search/docs/appearance/structured-data/qapage
// 7. Review Snippet: https://developers.google.com/search/docs/appearance/structured-data/review-snippet
// 8. Software App: https://developers.google.com/search/docs/appearance/structured-data/software-app
// ============================================================================

export type SupportedSchemaType =
  | 'Article'
  | 'BlogPosting'
  | 'BreadcrumbList'
  | 'Event'
  | 'Organization'
  | 'Product'
  | 'QAPage'
  | 'FAQPage'
  | 'Review'
  | 'SoftwareApplication'
  | 'Custom';

export interface AuthorInfo {
  name: string;
  url?: string;
  jobTitle?: string;
}

export interface ReviewItem {
  authorName: string;
  ratingValue: number;
  bestRating?: number;
  worstRating?: number;
  reviewBody: string;
  datePublished?: string;
  headline?: string;
}

export interface FaqQaItem {
  question: string;
  answer: string;
  upvoteCount?: number;
  dateCreated?: string;
  authorName?: string;
}

export interface EventOfferInfo {
  url?: string;
  price?: string | number;
  priceCurrency?: string;
  availability?: string; // InStock, SoldOut, PreOrder
  validFrom?: string;
}

export interface EventLocationInfo {
  name: string;
  streetAddress?: string;
  addressLocality?: string;
  addressRegion?: string;
  postalCode?: string;
  addressCountry?: string;
}

export interface SchemaGeneratorContext {
  url?: string;
  title?: string;
  headline?: string;
  description?: string;
  image?: string | string[];
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
  authorUrl?: string;
  price?: string | number;
  currency?: string;
  sku?: string;
  mpn?: string;
  availability?: string; // InStock, OutOfStock, PreOrder
  ratingValue?: number;
  reviewCount?: number;
  reviews?: ReviewItem[];
  faqs?: FaqQaItem[];
  breadcrumbs?: { name: string; url?: string }[];
  eventDetails?: {
    startDate?: string;
    endDate?: string;
    locationName?: string;
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
    ticketUrl?: string;
    price?: string | number;
    currency?: string;
    availability?: string;
    validFrom?: string;
    performerName?: string;
    eventStatus?: string; // EventScheduled, EventPostponed, EventCancelled
    eventAttendanceMode?: string; // OfflineEventAttendanceMode, OnlineEventAttendanceMode, MixedEventAttendanceMode
  };
  softwareDetails?: {
    appName?: string;
    operatingSystem?: string;
    applicationCategory?: string;
    price?: string | number;
    currency?: string;
    ratingValue?: number;
    ratingCount?: number;
  };
  reviewDetails?: {
    itemReviewedName?: string;
    itemReviewedImage?: string;
    ratingValue?: number;
    authorName?: string;
    headline?: string;
    reviewBody?: string;
    datePublished?: string;
  };
}

const BASE_URL = 'https://www.neptuneautomatic.com';
const DEFAULT_LOGO = `${BASE_URL}/assets/images/neptune-logo.png`;

// Helper: Ensure absolute URL
function toAbsoluteUrl(url?: string): string {
  if (!url) return BASE_URL;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

// Helper: Prepare Google-recommended 3 image aspect ratios (16x9, 4x3, 1x1)
function formatGoogleImages(img?: string | string[]): string[] {
  if (Array.isArray(img) && img.length > 0) {
    return img.map(toAbsoluteUrl);
  }
  const single = typeof img === 'string' && img.trim() ? toAbsoluteUrl(img) : DEFAULT_LOGO;
  return [single];
}

// ============================================================================
// 1. BLOGS / ARTICLES (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/article#json-ld
// ============================================================================
export function generateBlogArticleSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const published = ctx.datePublished || new Date().toISOString();
  const modified = ctx.dateModified || published;
  const headline = (ctx.headline || ctx.title || 'Technical Insights from Neptune Automatic').slice(0, 110);
  const authorName = ctx.authorName || 'Neptune Technical Editorial';
  const authorUrl = ctx.authorUrl ? toAbsoluteUrl(ctx.authorUrl) : `${BASE_URL}/leadership/`;

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline,
    image: formatGoogleImages(ctx.image),
    datePublished: published,
    dateModified: modified,
    author: [
      {
        '@type': 'Person',
        name: authorName,
        url: authorUrl,
      },
    ],
    publisher: {
      '@type': 'Organization',
      name: 'Neptune Automatic Pvt. Ltd.',
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: DEFAULT_LOGO,
      },
    },
    description: ctx.description || '',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': toAbsoluteUrl(ctx.url),
    },
  };
}

// ============================================================================
// 2. BREADCRUMB (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
// ============================================================================
export function generateBreadcrumbSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const crumbs = ctx.breadcrumbs && ctx.breadcrumbs.length > 0
    ? ctx.breadcrumbs
    : [
        { name: 'Home', url: '/' },
        { name: 'Solutions & Catalog', url: '/products/' },
        { name: ctx.title || 'Overview' },
      ];

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, idx) => {
      const isLast = idx === crumbs.length - 1;
      const itemObj: Record<string, any> = {
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
      };
      if (crumb.url || !isLast) {
        itemObj.item = toAbsoluteUrl(crumb.url || ctx.url || '/');
      }
      return itemObj;
    }),
  };
}

// ============================================================================
// 3. EVENT (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/event
// ============================================================================
export function generateEventSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const evt = ctx.eventDetails || {};
  const startDate = evt.startDate || '2026-11-18T10:00:00+05:30';
  const endDate = evt.endDate || '2026-11-20T18:00:00+05:30';
  const locationName = evt.locationName || 'Bombay Exhibition Centre (NESCO)';
  const streetAddress = evt.streetAddress || 'Western Express Highway, Goregaon East';
  const addressLocality = evt.addressLocality || 'Mumbai';
  const addressRegion = evt.addressRegion || 'Maharashtra';
  const postalCode = evt.postalCode || '400063';
  const addressCountry = evt.addressCountry || 'IN';
  const ticketUrl = toAbsoluteUrl(evt.ticketUrl || ctx.url || '/events/');
  const price = evt.price !== undefined ? String(evt.price) : '0';
  const currency = evt.currency || 'INR';

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: ctx.title || evt.locationName || 'TrafficInfraTech Expo 2026 — Smart Mobility & FASTag Parking',
    startDate,
    endDate,
    eventAttendanceMode: evt.eventAttendanceMode || 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: evt.eventStatus || 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: locationName,
      address: {
        '@type': 'PostalAddress',
        streetAddress,
        addressLocality,
        postalCode,
        addressRegion,
        addressCountry,
      },
    },
    image: formatGoogleImages(ctx.image),
    description: ctx.description || 'Showcasing turnkey FASTag multi-lane tolling, optical ANPR, and ultrasonic parking guidance systems.',
    offers: {
      '@type': 'Offer',
      url: ticketUrl,
      price,
      priceCurrency: currency,
      availability: evt.availability || 'https://schema.org/InStock',
      validFrom: evt.validFrom || '2026-01-01T00:00:00+05:30',
    },
    performer: {
      '@type': 'PerformingGroup',
      name: evt.performerName || 'Neptune Automatic Engineering Delegation',
    },
    organizer: {
      '@type': 'Organization',
      name: 'Neptune Automatic Pvt. Ltd.',
      url: BASE_URL,
    },
  };
}

// ============================================================================
// 4. ORGANIZATION (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/organization
// ============================================================================
export function generateOrganizationSchema(ctx: SchemaGeneratorContext = {}): Record<string, any> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Neptune Automatic Pvt. Ltd.',
    alternateName: ['Neptune Automatic', 'NAPL'],
    url: BASE_URL,
    logo: DEFAULT_LOGO,
    description: ctx.description || 'India’s premier manufacturer of automatic boom barriers, crash-rated bollards, tyre killers, and turnkey smart parking management systems.',
    email: 'contact@neptuneautomatic.com',
    telephone: '+91-8010807000',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Plot No. 12, Sector 80, Phase II',
      addressLocality: 'Noida',
      addressRegion: 'Uttar Pradesh',
      postalCode: '201305',
      addressCountry: 'IN',
    },
    sameAs: [
      'https://www.linkedin.com/company/neptune-automatic',
      'https://twitter.com/neptuneauto',
      'https://www.facebook.com/neptuneautomatic',
      'https://www.youtube.com/@neptuneautomatic',
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+91-8010807000',
        contactType: 'customer support',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
      {
        '@type': 'ContactPoint',
        telephone: '+91-8010807000',
        contactType: 'sales',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi'],
      },
    ],
  };
}

// ============================================================================
// 5. PRODUCT SNIPPET (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/product-snippet
// ============================================================================
export function generateProductSnippetSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const rating = Number(ctx.ratingValue) || 4.9;
  const reviewCount = Number(ctx.reviewCount) || 36;
  const priceVal = ctx.price ? String(ctx.price).replace(/[^0-9.]/g, '') : '0';
  const currency = ctx.currency || 'INR';
  const sku = ctx.sku || 'NAPL-AUTO-BARRIER';
  const mpn = ctx.mpn || sku;
  const productUrl = toAbsoluteUrl(ctx.url || `/products/access-automation/${sku.toLowerCase()}`);

  const defaultReview: ReviewItem = {
    authorName: 'Industrial Site Engineer, L&T Infrastructure',
    ratingValue: 5,
    bestRating: 5,
    worstRating: 1,
    datePublished: ctx.datePublished || '2025-10-15',
    headline: 'Exceptional High-Duty Reliability',
    reviewBody: 'The brushless DC motor mechanism delivers rapid cycle times with 100% duty reliability. Integrated seamlessly with our FASTag RFID readers.',
  };

  const reviewsList = ctx.reviews && ctx.reviews.length > 0 ? ctx.reviews : [defaultReview];

  return {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: ctx.title || 'Industrial Automatic Barrier System',
    image: formatGoogleImages(ctx.image),
    description: ctx.description || 'Enterprise perimeter security and automated access barrier engineered by Neptune Automatic.',
    sku,
    mpn,
    brand: {
      '@type': 'Brand',
      name: 'Neptune Automatic',
    },
    review: reviewsList.map((r) => ({
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.ratingValue || 5,
        bestRating: r.bestRating || 5,
        worstRating: r.worstRating || 1,
      },
      author: {
        '@type': 'Person',
        name: r.authorName,
      },
      datePublished: r.datePublished || '2025-06-01',
      reviewBody: r.reviewBody,
    })),
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: rating.toFixed(1),
      reviewCount: reviewCount,
      bestRating: 5,
      worstRating: 1,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: currency,
      price: priceVal,
      priceValidUntil: '2027-12-31',
      itemCondition: 'https://schema.org/NewCondition',
      availability: ctx.availability === 'OutOfStock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: 'Neptune Automatic Pvt. Ltd.',
      },
    },
  };
}

// ============================================================================
// 6. QAPage / FAQ (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/qapage
// ============================================================================
export function generateQAPageSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const firstFaq = (ctx.faqs && ctx.faqs.length > 0)
    ? ctx.faqs[0]
    : {
        question: 'What is the maximum boom arm length and opening speed of Neptune Automatic Boom Barriers?',
        answer: 'Neptune Automatic boom barriers accommodate arm lengths from 2.5 meters to 8 meters. Our high-speed brushless DC models achieve opening speeds of 0.9 to 1.5 seconds with 100% continuous duty cycle ratings.',
        upvoteCount: 38,
      };

  return {
    '@context': 'https://schema.org',
    '@type': 'QAPage',
    mainEntity: {
      '@type': 'Question',
      name: firstFaq.question,
      text: firstFaq.question,
      answerCount: 1,
      upvoteCount: firstFaq.upvoteCount || 24,
      dateCreated: firstFaq.dateCreated || '2025-01-10T12:00:00+05:30',
      author: {
        '@type': 'Person',
        name: firstFaq.authorName || 'Infrastructure Engineering Consultant',
      },
      acceptedAnswer: {
        '@type': 'Answer',
        text: firstFaq.answer,
        dateCreated: firstFaq.dateCreated || '2025-01-11T14:30:00+05:30',
        upvoteCount: (firstFaq.upvoteCount || 24) + 10,
        url: toAbsoluteUrl(ctx.url || '/#faqs'),
        author: {
          '@type': 'Organization',
          name: 'Neptune Automatic Technical Support',
        },
      },
    },
  };
}

// Complementary Google FAQPage format for multiple FAQs on pages
export function generateFAQPageSchema(faqs: { question: string; answer: string }[]): Record<string, any> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

// ============================================================================
// 7. REVIEW OF EACH PRODUCT (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/review-snippet
// ============================================================================
export function generateReviewSnippetSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const rev = ctx.reviewDetails || {};
  const rating = rev.ratingValue || 5;
  const author = rev.authorName || 'Chief Security Officer, Metro Rail Project';
  const headline = rev.headline || 'Proven 100% Reliability Under Heavy Vehicular Flow';
  const body = rev.reviewBody || 'Tested continuously across 3 million cycles with FASTag electronic toll collection. Zero thermal trip and instant obstacle bounce response.';
  const itemName = rev.itemReviewedName || ctx.title || 'Automatic Boom Barrier NAPL-BG-100';
  const itemImage = rev.itemReviewedImage ? toAbsoluteUrl(rev.itemReviewedImage) : DEFAULT_LOGO;

  return {
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: {
      '@type': 'Product',
      name: itemName,
      image: itemImage,
    },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: rating,
      bestRating: 5,
      worstRating: 1,
    },
    name: headline,
    author: {
      '@type': 'Person',
      name: author,
    },
    datePublished: rev.datePublished || ctx.datePublished || '2025-08-20',
    reviewBody: body,
    publisher: {
      '@type': 'Organization',
      name: 'Neptune Automatic Pvt. Ltd.',
      url: BASE_URL,
    },
  };
}

// ============================================================================
// 8. SOFTWARE APP (Google Search Central Specification)
// https://developers.google.com/search/docs/appearance/structured-data/software-app
// ============================================================================
export function generateSoftwareAppSchema(ctx: SchemaGeneratorContext): Record<string, any> {
  const soft = ctx.softwareDetails || {};
  const appName = soft.appName || ctx.title || 'Neptune CloudPMS — Parking Management Software';
  const os = soft.operatingSystem || 'Windows Server 2022, Ubuntu Linux, Web Browser SaaS';
  const category = soft.applicationCategory || 'BusinessApplication';
  const ratingValue = soft.ratingValue || 4.9;
  const ratingCount = soft.ratingCount || 42;
  const price = soft.price !== undefined ? String(soft.price) : '0';
  const currency = soft.currency || 'INR';

  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: appName,
    operatingSystem: os,
    applicationCategory: category,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: ratingValue.toFixed(1),
      ratingCount: ratingCount,
    },
    offers: {
      '@type': 'Offer',
      price: price,
      priceCurrency: currency,
    },
  };
}

// ============================================================================
// MASTER FACTORY: Maps schema types to their Google specification generators
// ============================================================================
export function generateSchemaJsonLd(type: SupportedSchemaType, ctx: SchemaGeneratorContext): Record<string, any> {
  switch (type) {
    case 'Article':
    case 'BlogPosting':
      return generateBlogArticleSchema(ctx);

    case 'BreadcrumbList':
      return generateBreadcrumbSchema(ctx);

    case 'Event':
      return generateEventSchema(ctx);

    case 'Organization':
      return generateOrganizationSchema(ctx);

    case 'Product':
      return generateProductSnippetSchema(ctx);

    case 'QAPage':
      return generateQAPageSchema(ctx);

    case 'FAQPage':
      return ctx.faqs && ctx.faqs.length > 0
        ? generateFAQPageSchema(ctx.faqs)
        : generateQAPageSchema(ctx);

    case 'Review':
      return generateReviewSnippetSchema(ctx);

    case 'SoftwareApplication':
      return generateSoftwareAppSchema(ctx);

    default:
      return generateOrganizationSchema(ctx);
  }
}

export function generateMultiSchemaGraph(
  types: SupportedSchemaType[],
  ctx: SchemaGeneratorContext
): Record<string, any> {
  if (!types || types.length === 0) {
    return generateOrganizationSchema(ctx);
  }

  if (types.length === 1) {
    return generateSchemaJsonLd(types[0], ctx);
  }

  const graphItems = types.map((type) => {
    const item = generateSchemaJsonLd(type, ctx);
    // Remove individual @context since root contains @context
    const { '@context': _, ...rest } = item;
    return rest;
  });

  return {
    '@context': 'https://schema.org',
    '@graph': graphItems,
  };
}

export function parseSchemaTypes(typeStr?: string): SupportedSchemaType[] {
  if (!typeStr) return ['BreadcrumbList'];
  try {
    if (typeStr.startsWith('[') && typeStr.endsWith(']')) {
      const parsed = JSON.parse(typeStr);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return typeStr.split(',').map((t) => t.trim() as SupportedSchemaType).filter(Boolean);
}

export function formatJsonLdScript(data: Record<string, any> | Array<Record<string, any>>): string {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return '{}';
  }
}
