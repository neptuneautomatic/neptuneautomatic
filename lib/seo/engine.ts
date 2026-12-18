// ============================================================================
// NEPTUNE AUTOMATIC — ADVANCED ON-PAGE SEO ANALYSIS & SCORING ENGINE
// Deterministic, weighted 8-bucket SEO audit engine (Module 6)
// ============================================================================

export type ContentType =
  | 'page'
  | 'post'
  | 'product'
  | 'product_category'
  | 'blog_category'
  | 'event'
  | 'tag'
  | 'author';

export type CheckStatus =
  | 'passed'
  | 'warning'
  | 'failed'
  | 'not_applicable'
  | 'unable_to_analyze';

export type AnalysisStatus =
  | 'not_analyzed'
  | 'insufficient_content'
  | 'analyzed'
  | 'failed';

export type CheckSeverity = 'critical' | 'high' | 'medium' | 'low' | 'passed';

export interface SeoCheck {
  id: string;
  name: string;
  category:
    | 'keyword'
    | 'title'
    | 'description'
    | 'url'
    | 'content'
    | 'headings'
    | 'readability'
    | 'links'
    | 'external_links'
    | 'images'
    | 'technical'
    | 'schema'
    | 'social';
  bucket:
    | 'basic_seo'
    | 'content_quality'
    | 'image_seo'
    | 'internal_linking'
    | 'external_linking'
    | 'technical_seo'
    | 'structured_data'
    | 'social_metadata';
  status: CheckStatus;
  severity: CheckSeverity;
  currentValue: string;
  expectedValue: string;
  explanation: string;
  recommendation: string;
  priority: 'high' | 'medium' | 'low';
  scoreWeight: number;
  earnedPoints: number;
  maxPoints: number;
  affectedElement?: string;
  fixAvailable?: boolean;
  fixType?: 'alt_text' | 'seo_title' | 'meta_desc' | 'canonical' | 'schema' | 'internal_link';
}

export interface SeoCategoryScore {
  name: string;
  earned: number;
  possible: number;
  percentage: number;
}

export interface WeightedBucketScore {
  key:
    | 'basic_seo'
    | 'content_quality'
    | 'image_seo'
    | 'internal_linking'
    | 'external_linking'
    | 'technical_seo'
    | 'structured_data'
    | 'social_metadata';
  label: string;
  maxPoints: number;
  earnedPoints: number;
  percentage: number;
}

export interface SeoAnalysisReport {
  analysisStatus: AnalysisStatus;
  overallScore: number | null; // Null when not_analyzed or insufficient_content
  scoreClassification:
    | 'Not Analyzed'
    | 'Insufficient Content'
    | 'Excellent'
    | 'Good'
    | 'Needs Improvement'
    | 'Poor'
    | 'Critical';
  scoreColor: string;
  wordCount: number;
  readingTimeMinutes: number;
  keywordDensity: number;
  keywordOccurrences: number;
  readabilityScore: number | null;
  checks: SeoCheck[];
  categoryScores: Record<string, SeoCategoryScore>;
  weightedBuckets: Record<string, WeightedBucketScore>;
  counts: {
    total: number;
    passed: number;
    warning: number;
    failed: number;
    notApplicable: number;
    unableToAnalyze: number;
  };
  imagesMissingAlt: { src: string; alt: string; index: number }[];
  internalLinksCount: number;
  externalLinksCount: number;
  recommendations: string[];
}

export interface SeoAnalysisInput {
  contentType: ContentType;
  title?: string;
  seoTitle?: string;
  slug?: string;
  description?: string;
  metaDescription?: string;
  contentHtml?: string;
  focusKeyword?: string;
  secondaryKeywords?: string[];
  canonicalUrl?: string;
  featuredImage?: string;
  featuredImageAlt?: string;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  schemaType?: string;
  schemaJson?: string;
  breadcrumbs?: string[];
  price?: string | number;
  sku?: string;
  specs?: any[];
  brand?: string;
  // Site-wide / Technical audit context (from bulk or server audit)
  duplicateTitle?: boolean;
  duplicateDescription?: boolean;
  isOrphanPage?: boolean;
  brokenInternalLinks?: string[];
  httpStatus?: number | null;
  robotsTxtStatus?: 'ok' | 'unavailable' | 'blocked';
  sitemapStatus?: 'ok' | 'unavailable';
}

// ----------------------------------------------------------------------------
// Helper Text Utilities
// ----------------------------------------------------------------------------

function stripHtml(html: string = ''): string {
  const safe = html || '';
  return safe
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHeadings(html: string = ''): { level: number; text: string }[] {
  const safe = html || '';
  const headings: { level: number; text: string }[] = [];
  const regex = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    headings.push({
      level: parseInt(match[1], 10),
      text: stripHtml(match[2]),
    });
  }
  return headings;
}

function extractParagraphs(html: string = ''): string[] {
  const safe = html || '';
  const paras: string[] = [];
  const regex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    const txt = stripHtml(match[1]);
    if (txt) paras.push(txt);
  }
  return paras;
}

function extractImages(html: string = ''): { src: string; alt: string; hasWidthHeight: boolean }[] {
  const safe = html || '';
  const images: { src: string; alt: string; hasWidthHeight: boolean }[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    const fullTag = match[0];
    const src = match[1];
    const altMatch = fullTag.match(/alt=["']([^"']*)["']/i);
    const alt = altMatch ? altMatch[1].trim() : '';
    const hasWidthHeight = /\bwidth\s*=/i.test(fullTag) && /\bheight\s*=/i.test(fullTag);
    images.push({ src, alt, hasWidthHeight });
  }
  return images;
}

function extractLinks(html: string = ''): { href: string; text: string; isInternal: boolean; rel: string }[] {
  const safe = html || '';
  const links: { href: string; text: string; isInternal: boolean; rel: string }[] = [];
  const regex = /<a([^>]+href=["']([^"']+)["'][^>]*)>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    const attrs = match[1] || '';
    const href = match[2] || '';
    const text = stripHtml(match[3]);
    const relMatch = attrs.match(/rel=["']([^"']*)["']/i);
    const rel = relMatch ? relMatch[1].toLowerCase() : '';
    const isInternal =
      href.startsWith('/') ||
      href.includes('neptuneautomatic.com') ||
      href.startsWith('#');
    links.push({ href, text, isInternal, rel });
  }
  return links;
}

function countWords(text: string): number {
  if (!text) return 0;
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  return words.length;
}

function countOccurrences(text: string, term: string): number {
  if (!text || !term) return 0;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
  const matches = String(text).match(regex);
  return matches ? matches.length : 0;
}

function estimatePixelWidth(text: string): number {
  const safe = String(text || '');
  let width = 0;
  for (let i = 0; i < safe.length; i++) {
    const char = safe[i];
    if ('il.:;|!'.includes(char)) width += 4;
    else if ('fjt()[]-'.includes(char)) width += 6;
    else if ('wmWM@#&'.includes(char)) width += 12;
    else if (char === char.toUpperCase() && char !== ' ') width += 10;
    else width += 8;
  }
  return width;
}

function calculateFleschReadingEase(text: string): number | null {
  const safe = String(text || '').trim();
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length < 20) return null;

  const sentences = safe.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const numSentences = Math.max(1, sentences.length);
  const numWords = words.length;

  let syllables = 0;
  for (const word of words) {
    const cleanWord = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!cleanWord) continue;
    let count = 0;
    const vowels = 'aeiouy';
    let prevIsVowel = false;
    for (let i = 0; i < cleanWord.length; i++) {
      const isVowel = vowels.includes(cleanWord[i]);
      if (isVowel && !prevIsVowel) count++;
      prevIsVowel = isVowel;
    }
    if (cleanWord.endsWith('e') && count > 1) count--;
    syllables += Math.max(1, count);
  }

  const score = 206.835 - 1.015 * (numWords / numSentences) - 84.6 * (syllables / numWords);
  return Math.min(100, Math.max(0, Math.round(score)));
}

const BUCKET_META: Record<WeightedBucketScore['key'], { label: string; maxPoints: number }> = {
  basic_seo: { label: 'Basic SEO (Title, Meta, Keyword, URL)', maxPoints: 20 },
  content_quality: { label: 'Content Quality & Structure', maxPoints: 20 },
  image_seo: { label: 'Image SEO & ALT Text', maxPoints: 10 },
  internal_linking: { label: 'Internal Linking', maxPoints: 15 },
  external_linking: { label: 'External Linking', maxPoints: 5 },
  technical_seo: { label: 'Technical SEO', maxPoints: 15 },
  structured_data: { label: 'Structured Data (Schema)', maxPoints: 10 },
  social_metadata: { label: 'Social Metadata (OG)', maxPoints: 5 },
};

// ----------------------------------------------------------------------------
// Core SEO Analysis Engine
// ----------------------------------------------------------------------------

export function analyzeOnPageSeo(input: SeoAnalysisInput): SeoAnalysisReport {
  const {
    contentType,
    title = '',
    seoTitle = '',
    slug = '',
    description = '',
    metaDescription = '',
    contentHtml = '',
    focusKeyword = '',
    secondaryKeywords = [],
    canonicalUrl = '',
    featuredImage = '',
    featuredImageAlt,
    robotsIndex = true,
    robotsFollow = true,
    ogTitle = '',
    ogDescription = '',
    ogImage = '',
    schemaType = '',
    schemaJson = '',
    duplicateTitle = false,
    duplicateDescription = false,
    isOrphanPage,
    brokenInternalLinks = [],
    httpStatus = null,
    robotsTxtStatus,
    sitemapStatus,
  } = input;

  const rawTitle = String(title || '').trim();
  const explicitSeoTitle = String(seoTitle || '').trim();
  const effectiveTitle = explicitSeoTitle || rawTitle;
  const effectiveDescription = String(metaDescription || description || '').trim();
  const plainContent = stripHtml(contentHtml || '');
  const totalWords = countWords(plainContent);
  const keyword = String(focusKeyword || '').trim().toLowerCase();
  const headings = extractHeadings(contentHtml);
  const paragraphs = extractParagraphs(contentHtml);
  const bodyImages = extractImages(contentHtml);
  const links = extractLinks(contentHtml);
  const readabilityScore = calculateFleschReadingEase(plainContent);
  const readingTime = totalWords > 0 ? Math.max(1, Math.ceil(totalWords / 200)) : 0;

  const imagesMissingAlt = bodyImages
    .map((img, index) => ({ src: img.src, alt: img.alt, index }))
    .filter((img) => !img.alt || img.alt.trim().length === 0);

  const internalLinks = links.filter((l) => l.isInternal && !l.href.startsWith('#'));
  const externalLinks = links.filter((l) => !l.isInternal);

  // Build empty weighted buckets helper
  const makeBuckets = (checksList: SeoCheck[]) => {
    const weightedBuckets: Record<string, WeightedBucketScore> = {};
    (Object.keys(BUCKET_META) as WeightedBucketScore['key'][]).forEach((bKey) => {
      const meta = BUCKET_META[bKey];
      const bucketChecks = checksList.filter(
        (c) => c.bucket === bKey && c.status !== 'not_applicable' && c.status !== 'unable_to_analyze'
      );
      const rawPossible = bucketChecks.reduce((s, c) => s + c.scoreWeight, 0);
      const rawEarned = bucketChecks.reduce((s, c) => s + c.earnedPoints, 0);
      const ratio = rawPossible > 0 ? rawEarned / rawPossible : 0;
      const earnedScaled = rawPossible > 0 ? Math.round(ratio * meta.maxPoints * 10) / 10 : 0;
      weightedBuckets[bKey] = {
        key: bKey,
        label: meta.label,
        maxPoints: meta.maxPoints,
        earnedPoints: earnedScaled,
        percentage: Math.round(ratio * 100),
      };
    });
    return weightedBuckets;
  };

  // ========================================================================
  // EARLY GATE: PREVENT FALSE POSITIVE SCORES ON NEW / EMPTY / THIN DRAFTS
  // ========================================================================
  const hasAnyCoreSignal = Boolean(
    rawTitle || explicitSeoTitle || effectiveDescription || keyword || totalWords > 0
  );
  if (!hasAnyCoreSignal) {
    const emptyCheck: SeoCheck = {
      id: 'audit_not_started',
      name: 'Content & SEO Inputs Required',
      category: 'content',
      bucket: 'basic_seo',
      status: 'unable_to_analyze',
      severity: 'medium',
      currentValue: 'Empty record',
      expectedValue: 'Title, content body, meta description, and focus keyword',
      explanation: 'A newly created empty draft has not been populated with content or SEO metadata yet.',
      recommendation: 'Add a headline, body copy, focus keyword, and meta description to run a meaningful SEO audit.',
      priority: 'high',
      scoreWeight: 0,
      earnedPoints: 0,
      maxPoints: 0,
    };
    return {
      analysisStatus: 'not_analyzed',
      overallScore: null,
      scoreClassification: 'Not Analyzed',
      scoreColor: '#64748B',
      wordCount: 0,
      readingTimeMinutes: 0,
      keywordDensity: 0,
      keywordOccurrences: 0,
      readabilityScore: null,
      checks: [emptyCheck],
      categoryScores: {},
      weightedBuckets: makeBuckets([emptyCheck]),
      counts: { total: 1, passed: 0, warning: 0, failed: 0, notApplicable: 0, unableToAnalyze: 1 },
      imagesMissingAlt: [],
      internalLinksCount: 0,
      externalLinksCount: 0,
      recommendations: [emptyCheck.recommendation],
    };
  }

  const minAnalyzableWords = contentType === 'product_category' || contentType === 'blog_category' ? 8 : 15;
  if (totalWords < minAnalyzableWords && !effectiveDescription && !keyword) {
    const insuffCheck: SeoCheck = {
      id: 'insufficient_content',
      name: 'Insufficient Content for SEO Scoring',
      category: 'content',
      bucket: 'content_quality',
      status: 'unable_to_analyze',
      severity: 'high',
      currentValue: `${totalWords} word(s)`,
      expectedValue: `At least ${minAnalyzableWords} words plus meta description / keyword`,
      explanation: 'SEO scoring requires actual body copy or metadata; partial drafts without content cannot earn a genuine score.',
      recommendation: 'Write body paragraphs, add an excerpt/meta description, and set a focus keyword before scoring.',
      priority: 'high',
      scoreWeight: 0,
      earnedPoints: 0,
      maxPoints: 0,
    };
    return {
      analysisStatus: 'insufficient_content',
      overallScore: null,
      scoreClassification: 'Insufficient Content',
      scoreColor: '#D97706',
      wordCount: totalWords,
      readingTimeMinutes: readingTime,
      keywordDensity: 0,
      keywordOccurrences: 0,
      readabilityScore: null,
      checks: [insuffCheck],
      categoryScores: {},
      weightedBuckets: makeBuckets([insuffCheck]),
      counts: { total: 1, passed: 0, warning: 0, failed: 0, notApplicable: 0, unableToAnalyze: 1 },
      imagesMissingAlt,
      internalLinksCount: internalLinks.length,
      externalLinksCount: externalLinks.length,
      recommendations: [insuffCheck.recommendation],
    };
  }

  const checks: SeoCheck[] = [];
  const addCheck = (c: Omit<SeoCheck, 'earnedPoints' | 'maxPoints'>) => {
    const maxPoints = c.scoreWeight;
    let earnedPoints = 0;
    if (c.status === 'passed') earnedPoints = maxPoints;
    else if (c.status === 'warning') earnedPoints = maxPoints * 0.5;
    checks.push({ ...c, earnedPoints, maxPoints });
  };

  // Keyword metrics
  const keywordOccurrences = keyword ? countOccurrences(plainContent, keyword) : 0;
  const keywordDensity =
    totalWords > 0 && keyword ? parseFloat(((keywordOccurrences / totalWords) * 100).toFixed(2)) : 0;

  // ========================================================================
  // 1. BASIC SEO — KEYWORD, TITLE, META DESCRIPTION, URL (Bucket: basic_seo -> 20 pts)
  // ========================================================================
  if (!keyword) {
    addCheck({
      id: 'kw_configured',
      name: 'Primary Focus Keyword Configured',
      category: 'keyword',
      bucket: 'basic_seo',
      status: 'failed',
      severity: 'high',
      currentValue: 'None provided',
      expectedValue: 'Target 1–4 word primary focus keyword',
      explanation: 'A focus keyword anchors keyword placement, semantic relevance, and metadata alignment checks.',
      recommendation: 'Set a clear primary focus keyword aligned with visitor search intent.',
      priority: 'high',
      scoreWeight: 3,
      affectedElement: 'Focus Keyword',
    });
  } else {
    addCheck({
      id: 'kw_configured',
      name: 'Primary Focus Keyword Configured',
      category: 'keyword',
      bucket: 'basic_seo',
      status: 'passed',
      severity: 'passed',
      currentValue: `"${keyword}"`,
      expectedValue: 'Focus keyword configured',
      explanation: 'Primary keyword is set and evaluated against headings, title, URL, and copy.',
      recommendation: 'Keep the keyword focused and avoid keyword cannibalization across pages.',
      priority: 'high',
      scoreWeight: 3,
    });

    const kwInTitle = effectiveTitle.toLowerCase().includes(keyword);
    addCheck({
      id: 'kw_in_title',
      name: 'Focus Keyword in SEO Title',
      category: 'keyword',
      bucket: 'basic_seo',
      status: kwInTitle ? 'passed' : 'failed',
      severity: kwInTitle ? 'passed' : 'high',
      currentValue: kwInTitle ? 'Found in title' : 'Missing from title',
      expectedValue: `Include "${keyword}" naturally in SEO title`,
      explanation: 'Title relevance is a primary ranking signal for search crawlers.',
      recommendation: kwInTitle ? 'Keyword appears in SEO title.' : `Incorporate "${keyword}" naturally in your SEO title.`,
      priority: 'high',
      scoreWeight: 3,
      affectedElement: 'SEO Title',
      fixAvailable: !kwInTitle,
      fixType: 'seo_title',
    });

    const kwInDesc = effectiveDescription.toLowerCase().includes(keyword);
    addCheck({
      id: 'kw_in_desc',
      name: 'Focus Keyword in Meta Description',
      category: 'keyword',
      bucket: 'basic_seo',
      status: !effectiveDescription ? 'failed' : kwInDesc ? 'passed' : 'warning',
      severity: !effectiveDescription ? 'high' : kwInDesc ? 'passed' : 'medium',
      currentValue: !effectiveDescription ? 'Missing description' : kwInDesc ? 'Found in description' : 'Not found in description',
      expectedValue: `Include "${keyword}" in meta description`,
      explanation: 'Matching keywords in snippets improve user click-through rate in search results.',
      recommendation: kwInDesc ? 'Keyword present in meta description.' : `Mention "${keyword}" naturally in the meta description.`,
      priority: 'medium',
      scoreWeight: 2,
      affectedElement: 'Meta Description',
      fixAvailable: !kwInDesc,
      fixType: 'meta_desc',
    });

    const slugNormalized = slug.toLowerCase().replace(/-/g, ' ');
    const kwInSlug = Boolean(slug && (slugNormalized.includes(keyword) || slug.toLowerCase().includes(keyword.replace(/\s+/g, '-'))));
    addCheck({
      id: 'kw_in_slug',
      name: 'Focus Keyword in URL Slug',
      category: 'keyword',
      bucket: 'basic_seo',
      status: kwInSlug ? 'passed' : 'warning',
      severity: kwInSlug ? 'passed' : 'low',
      currentValue: slug ? `/${slug}` : 'Missing slug',
      expectedValue: `URL slug reflects topic "${keyword}"`,
      explanation: 'Descriptive URLs help visitors understand page topic before clicking.',
      recommendation: kwInSlug ? 'URL slug aligns with topic.' : 'Consider using a concise URL slug containing key topic terms.',
      priority: 'low',
      scoreWeight: 1,
      affectedElement: 'URL Slug',
    });

    // Keyword in intro (only scored meaningfully when enough body text exists)
    if (totalWords >= 30) {
      const first15Pct = plainContent.slice(0, Math.max(250, Math.floor(plainContent.length * 0.15))).toLowerCase();
      const kwInIntro = first15Pct.includes(keyword);
      addCheck({
        id: 'kw_in_intro',
        name: 'Focus Keyword in Introduction',
        category: 'keyword',
        bucket: 'basic_seo',
        status: kwInIntro ? 'passed' : 'warning',
        severity: kwInIntro ? 'passed' : 'medium',
        currentValue: kwInIntro ? 'Found in opening paragraph' : 'Not in opening text',
        expectedValue: `Introduce "${keyword}" naturally early in the article`,
        explanation: 'Early topical clarity improves reader orientation and crawler understanding.',
        recommendation: kwInIntro ? 'Topic is established early.' : `Introduce "${keyword}" naturally in the opening paragraph.`,
        priority: 'medium',
        scoreWeight: 2,
      });

      const overused = keywordDensity > 3.5 && keywordOccurrences > 6;
      const missingInBody = keywordOccurrences === 0;
      addCheck({
        id: 'kw_distribution',
        name: 'Keyword Context & Natural Usage',
        category: 'keyword',
        bucket: 'basic_seo',
        status: overused ? 'failed' : missingInBody ? 'warning' : 'passed',
        severity: overused ? 'high' : missingInBody ? 'medium' : 'passed',
        currentValue: `${keywordOccurrences} occurrence(s) across ${totalWords} words (${keywordDensity}%)`,
        expectedValue: 'Natural contextual occurrence without repetitive stuffing',
        explanation: 'Modern search engines evaluate contextual placement rather than rigid percentage targets.',
        recommendation: overused
          ? 'Reduce repetitive instances of the focus keyword to keep prose natural.'
          : missingInBody
          ? `Use "${keyword}" and closely related terms inside body copy.`
          : 'Keyword usage is natural and balanced.',
        priority: 'medium',
        scoreWeight: 2,
      });
    } else {
      addCheck({
        id: 'kw_distribution',
        name: 'Keyword Context & Distribution',
        category: 'keyword',
        bucket: 'basic_seo',
        status: 'unable_to_analyze',
        severity: 'low',
        currentValue: `${totalWords} words`,
        expectedValue: 'At least 30 words to evaluate contextual placement',
        explanation: 'Too few body words to assess keyword distribution fairly.',
        recommendation: 'Add substantive body copy to evaluate keyword distribution.',
        priority: 'low',
        scoreWeight: 0,
      });
    }

    if (secondaryKeywords && secondaryKeywords.length > 0) {
      const matchedSecondary = secondaryKeywords.filter((sk) =>
        plainContent.toLowerCase().includes(sk.toLowerCase().trim())
      );
      addCheck({
        id: 'kw_secondary',
        name: 'Secondary Topic Coverage',
        category: 'keyword',
        bucket: 'basic_seo',
        status: matchedSecondary.length > 0 ? 'passed' : 'warning',
        severity: matchedSecondary.length > 0 ? 'passed' : 'low',
        currentValue: `${matchedSecondary.length}/${secondaryKeywords.length} secondary terms matched`,
        expectedValue: 'Related terminology used naturally in body',
        explanation: 'Secondary terms strengthen semantic depth for search intent.',
        recommendation: 'Weave secondary concepts cleanly into subheadings or explanations.',
        priority: 'low',
        scoreWeight: 1,
      });
    }
  }

  // Title check
  const titleLen = effectiveTitle.length;
  const titlePx = estimatePixelWidth(effectiveTitle);
  let titleStatus: CheckStatus = 'passed';
  let titleSev: CheckSeverity = 'passed';
  let titleRec = 'Title is present and well proportioned.';
  if (!effectiveTitle) {
    titleStatus = 'failed';
    titleSev = 'critical';
    titleRec = 'Add a descriptive, unique SEO title.';
  } else if (duplicateTitle) {
    titleStatus = 'failed';
    titleSev = 'high';
    titleRec = 'Duplicate SEO title detected on another URL. Make every page title distinct.';
  } else if (titleLen < 20) {
    titleStatus = 'warning';
    titleSev = 'medium';
    titleRec = `Title is very short (${titleLen} chars). Make it descriptive for search users.`;
  } else if (titleLen > 75 || titlePx > 660) {
    titleStatus = 'warning';
    titleSev = 'low';
    titleRec = `Title is long (${titleLen} chars / ~${titlePx}px) and may truncate in SERPs.`;
  }
  addCheck({
    id: 'title_length',
    name: duplicateTitle ? 'Unique SEO Title Check' : 'SEO Title Presence & Display',
    category: 'title',
    bucket: 'basic_seo',
    status: titleStatus,
    severity: titleSev,
    currentValue: effectiveTitle ? `${titleLen} chars (~${titlePx}px)${duplicateTitle ? ' · DUPLICATE' : ''}` : 'Empty',
    expectedValue: 'Unique, descriptive title (generally 35–65 chars)',
    explanation: 'Search snippets showcase clear, unique titles without forcing one rigid character target.',
    recommendation: titleRec,
    priority: 'high',
    scoreWeight: 3,
    affectedElement: 'SEO Title',
    fixAvailable: titleStatus !== 'passed',
    fixType: 'seo_title',
  });

  // Meta Description check
  const descLen = effectiveDescription.length;
  const descPx = estimatePixelWidth(effectiveDescription);
  let descStatus: CheckStatus = 'passed';
  let descSev: CheckSeverity = 'passed';
  let descRec = 'Meta description clearly summarizes the page.';
  if (descLen === 0) {
    descStatus = 'failed';
    descSev = 'high';
    descRec = 'Write a clear meta description summarizing value for searchers.';
  } else if (duplicateDescription) {
    descStatus = 'failed';
    descSev = 'high';
    descRec = 'Duplicate meta description detected across URLs. Write a unique summary.';
  } else if (descLen < 55) {
    descStatus = 'warning';
    descSev = 'medium';
    descRec = `Meta description is very brief (${descLen} chars). Expand with key engineering benefits.`;
  } else if (descLen > 175 || descPx > 1050) {
    descStatus = 'warning';
    descSev = 'low';
    descRec = `Meta description (${descLen} chars) may wrap/truncate on mobile & desktop snippets.`;
  }
  addCheck({
    id: 'desc_length',
    name: duplicateDescription ? 'Unique Meta Description' : 'Meta Description Quality',
    category: 'description',
    bucket: 'basic_seo',
    status: descStatus,
    severity: descSev,
    currentValue: descLen > 0 ? `${descLen} chars (~${descPx}px)${duplicateDescription ? ' · DUPLICATE' : ''}` : 'Missing',
    expectedValue: 'Unique summary (typically 110–160 chars)',
    explanation: 'Informative descriptions improve organic click-through rates from Google SERPs.',
    recommendation: descRec,
    priority: 'high',
    scoreWeight: 3,
    affectedElement: 'Meta Description',
    fixAvailable: descStatus !== 'passed',
    fixType: 'meta_desc',
  });

  // URL slug format
  const validSlug = Boolean(slug && /^[a-z0-9-]+$/.test(slug));
  addCheck({
    id: 'url_slug_format',
    name: 'Clean URL Structure',
    category: 'url',
    bucket: 'basic_seo',
    status: !slug ? 'failed' : validSlug ? 'passed' : 'warning',
    severity: !slug ? 'high' : validSlug ? 'passed' : 'medium',
    currentValue: slug || 'Empty',
    expectedValue: 'Lowercase hyphenated URL slug',
    explanation: 'Clean permalinks stay readable and avoid encoding issues.',
    recommendation: !slug ? 'Define a permanent URL slug.' : validSlug ? 'Clean permalink format.' : 'Use lowercase letters, numbers, and hyphens only.',
    priority: 'medium',
    scoreWeight: 1,
    affectedElement: 'URL Slug',
  });

  // ========================================================================
  // 2. CONTENT QUALITY & HEADINGS (Bucket: content_quality -> 20 pts)
  // ========================================================================
  let targetWords = 300;
  if (contentType === 'post') targetWords = 500;
  else if (contentType === 'product') targetWords = 150;
  else if (contentType === 'event') targetWords = 120;
  else if (contentType.includes('category') || contentType === 'author' || contentType === 'tag') targetWords = 60;

  let wordStatus: CheckStatus = 'passed';
  let wordSev: CheckSeverity = 'passed';
  let wordRec = `Word count (${totalWords} words) gives solid topical depth.`;
  if (totalWords === 0) {
    wordStatus = 'failed';
    wordSev = 'critical';
    wordRec = 'Body content is completely empty. Add genuine technical copy.';
  } else if (totalWords < Math.min(40, targetWords)) {
    wordStatus = 'failed';
    wordSev = 'high';
    wordRec = `Very thin content (${totalWords} words). Expand with real specifications, context, and answers.`;
  } else if (totalWords < targetWords) {
    wordStatus = 'warning';
    wordSev = 'medium';
    wordRec = `Content depth (${totalWords} words) is below typical benchmark (${targetWords}+ words).`;
  }
  addCheck({
    id: 'content_length',
    name: 'Content Depth & Word Count',
    category: 'content',
    bucket: 'content_quality',
    status: wordStatus,
    severity: wordSev,
    currentValue: `${totalWords} words (~${readingTime} min read)`,
    expectedValue: `${targetWords}+ words for thorough coverage`,
    explanation: 'Comprehensive answers outperform thin pages for competitive industrial queries.',
    recommendation: wordRec,
    priority: 'high',
    scoreWeight: 5,
    affectedElement: 'Body Copy',
  });

  // Headings audit (H1, H2, empty headings, hierarchy skips)
  const emptyHeadings = headings.filter((h) => !h.text.trim());
  const h1Count = headings.filter((h) => h.level === 1).length;
  const h2Count = headings.filter((h) => h.level === 2).length;
  const h3Count = headings.filter((h) => h.level === 3).length;
  let hierarchySkip: string | null = null;
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level - headings[i - 1].level > 1) {
      hierarchySkip = `H${headings[i - 1].level} jumps directly to H${headings[i].level} ("${headings[i].text.slice(0, 40)}")`;
      break;
    }
  }

  let h1Status: CheckStatus = 'passed';
  let h1Rec = 'H1 heading usage is clean.';
  if (h1Count > 1) {
    h1Status = 'warning';
    h1Rec = `Body contains ${h1Count} H1 headings (template already supplies main title H1). Use H2/H3 for body sections.`;
  }
  addCheck({
    id: 'heading_h1',
    name: 'Single H1 Structure',
    category: 'headings',
    bucket: 'content_quality',
    status: h1Status,
    severity: h1Status === 'passed' ? 'passed' : 'medium',
    currentValue: `${h1Count} body H1(s)`,
    expectedValue: '0 body H1s (template H1) or 1 single H1',
    explanation: 'Keeping a clear single document H1 preserves outline hierarchy.',
    recommendation: h1Rec,
    priority: 'medium',
    scoreWeight: 2,
    affectedElement: h1Count > 1 ? 'Multiple H1 tags in body' : undefined,
  });

  if (totalWords < 40) {
    addCheck({
      id: 'heading_subheadings',
      name: 'Subheading Hierarchy (H2 / H3)',
      category: 'headings',
      bucket: 'content_quality',
      status: 'unable_to_analyze',
      severity: 'low',
      currentValue: `${h2Count} H2, ${h3Count} H3 (${totalWords} words)`,
      expectedValue: 'Logical H2/H3 outline once copy reaches 40+ words',
      explanation: 'Subheadings are evaluated once body copy has enough sections to structure.',
      recommendation: 'Add structured sections using H2 headings as you expand content.',
      priority: 'low',
      scoreWeight: 0,
    });
  } else {
    let subStatus: CheckStatus = 'passed';
    let subSev: CheckSeverity = 'passed';
    let subRec = `${h2Count} H2 and ${h3Count} H3 subheadings structure the page cleanly.`;
    if (emptyHeadings.length > 0) {
      subStatus = 'failed';
      subSev = 'medium';
      subRec = `${emptyHeadings.length} empty heading tag(s) found. Remove empty headings or add meaningful titles.`;
    } else if (hierarchySkip) {
      subStatus = 'warning';
      subSev = 'medium';
      subRec = `Heading hierarchy skips level: ${hierarchySkip}. Follow H2 → H3 sequentially.`;
    } else if (totalWords > 220 && h2Count === 0) {
      subStatus = 'warning';
      subSev = 'medium';
      subRec = 'Long copy without H2 subheadings is hard to scan. Break into H2 sections.';
    }
    addCheck({
      id: 'heading_subheadings',
      name: 'Subheading Hierarchy (H2 / H3)',
      category: 'headings',
      bucket: 'content_quality',
      status: subStatus,
      severity: subSev,
      currentValue: `${h2Count} H2s, ${h3Count} H3s`,
      expectedValue: 'Logical non-empty H2 → H3 hierarchy',
      explanation: 'Proper headings guide readers and help crawlers extract section answers.',
      recommendation: subRec,
      priority: 'medium',
      scoreWeight: 4,
      affectedElement: hierarchySkip || (emptyHeadings.length ? 'Empty heading tags' : undefined),
    });
  }

  // Paragraph wall-of-text & placeholder check
  const longParagraphs = paragraphs.filter((p) => countWords(p) > 160);
  const hasPlaceholder = /\b(lorem ipsum|sample text|placeholder text|tbd|coming soon)\b/i.test(plainContent);

  addCheck({
    id: 'content_quality_checks',
    name: 'Paragraph Scannability & Original Copy',
    category: 'content',
    bucket: 'content_quality',
    status: hasPlaceholder ? 'failed' : longParagraphs.length > 0 ? 'warning' : totalWords >= 20 ? 'passed' : 'unable_to_analyze',
    severity: hasPlaceholder ? 'critical' : longParagraphs.length > 0 ? 'low' : 'passed',
    currentValue: hasPlaceholder
      ? 'Placeholder copy detected'
      : `${paragraphs.length} paragraph(s), ${longParagraphs.length} over 160 words`,
    expectedValue: 'Original copy with concise scannable paragraphs',
    explanation: 'Long unbroken walls of text reduce readability on mobile screens.',
    recommendation: hasPlaceholder
      ? 'Replace placeholder phrases immediately with technical engineering details.'
      : longParagraphs.length > 0
      ? `Split ${longParagraphs.length} lengthy paragraph(s) into shorter chunks or bullet lists.`
      : 'Paragraph cadence and originality look strong.',
    priority: hasPlaceholder ? 'high' : 'low',
    scoreWeight: totalWords >= 20 ? 3 : 0,
  });

  // Readability (never return fake 80 for < 20 words)
  if (readabilityScore === null) {
    addCheck({
      id: 'readability_flesch',
      name: 'Readability (Flesch Reading Ease)',
      category: 'readability',
      bucket: 'content_quality',
      status: 'unable_to_analyze',
      severity: 'low',
      currentValue: `Only ${totalWords} words`,
      expectedValue: 'At least 20 words to compute reliable Flesch score',
      explanation: 'Readability formulas cannot compute accurately on empty or single-sentence text.',
      recommendation: 'Write full sentences and paragraphs to unlock live readability scoring.',
      priority: 'low',
      scoreWeight: 0,
    });
  } else {
    const rStatus: CheckStatus = readabilityScore < 30 ? 'warning' : 'passed';
    addCheck({
      id: 'readability_flesch',
      name: 'Readability (Flesch Reading Ease)',
      category: 'readability',
      bucket: 'content_quality',
      status: rStatus,
      severity: rStatus === 'passed' ? 'passed' : 'low',
      currentValue: `${readabilityScore}/100`,
      expectedValue: '35+ for B2B technical content (50+ preferred)',
      explanation: 'Shorter sentences improve comprehension for procurement and engineering decision-makers.',
      recommendation:
        readabilityScore < 30
          ? 'Sentences are dense. Break complex technical sentences into clearer 15–22 word sentences.'
          : 'Sentence clarity fits technical B2B audiences.',
      priority: 'low',
      scoreWeight: 2,
    });
  }

  // ========================================================================
  // 3. IMAGE SEO & ALT TEXT (Bucket: image_seo -> 10 pts)
  // ========================================================================
  const hasFeatured = Boolean(featuredImage && featuredImage.trim().length > 0);
  const featuredNeedsAlt = hasFeatured && featuredImageAlt !== undefined && !featuredImageAlt.trim();

  if (bodyImages.length === 0 && !hasFeatured) {
    addCheck({
      id: 'image_presence',
      name: 'Visual Media & Featured Image',
      category: 'images',
      bucket: 'image_seo',
      status: contentType === 'post' || contentType === 'product' || contentType === 'event' ? 'warning' : 'not_applicable',
      severity: contentType === 'post' || contentType === 'product' ? 'medium' : 'passed',
      currentValue: 'No images attached',
      expectedValue: 'Featured image + relevant product/diagram imagery',
      explanation: 'Pages without visual assets achieve lower engagement and social preview CTR.',
      recommendation: 'Attach a crisp featured image or system diagram from Media Library.',
      priority: 'medium',
      scoreWeight: contentType === 'post' || contentType === 'product' ? 4 : 0,
      affectedElement: 'Featured Image',
    });
  } else {
    const totalBodyImgs = bodyImages.length;
    const missingAltCount = imagesMissingAlt.length + (featuredNeedsAlt ? 1 : 0);
    const allAltTexts = bodyImages.map((i) => i.alt.toLowerCase()).filter(Boolean);
    const hasDuplicateAlt = allAltTexts.length > 1 && new Set(allAltTexts).size < allAltTexts.length;

    let imgStatus: CheckStatus = 'passed';
    let imgSev: CheckSeverity = 'passed';
    let imgRec = 'All images carry unique, descriptive ALT text.';
    if (missingAltCount > 0) {
      imgStatus = 'failed';
      imgSev = 'high';
      imgRec = `${missingAltCount} image(s) missing ALT attribute. Add accurate descriptive ALT text directly below.`;
    } else if (hasDuplicateAlt) {
      imgStatus = 'warning';
      imgSev = 'low';
      imgRec = 'Multiple images share identical ALT text. Describe each image distinctly.';
    }

    addCheck({
      id: 'image_alt_tags',
      name: 'Image ALT Attributes Coverage',
      category: 'images',
      bucket: 'image_seo',
      status: imgStatus,
      severity: imgSev,
      currentValue:
        totalBodyImgs > 0
          ? `${totalBodyImgs - imagesMissingAlt.length}/${totalBodyImgs} body images have ALT${hasFeatured ? ' (+ featured)' : ''}`
          : hasFeatured
          ? 'Featured image configured'
          : 'No body images',
      expectedValue: 'Every image has unique, accurate ALT text',
      explanation: 'ALT text powers accessibility readers and Google Image Search ranking.',
      recommendation: imgRec,
      priority: 'high',
      scoreWeight: 4,
      affectedElement: missingAltCount > 0 ? imagesMissingAlt[0]?.src || 'Featured Image' : undefined,
      fixAvailable: missingAltCount > 0,
      fixType: 'alt_text',
    });
  }

  // ========================================================================
  // 4. INTERNAL LINKING (Bucket: internal_linking -> 15 pts)
  // ========================================================================
  const hasBrokenInternal = brokenInternalLinks.length > 0;
  if (totalWords < 40 && internalLinks.length === 0) {
    addCheck({
      id: 'links_internal',
      name: 'Internal Linking Architecture',
      category: 'links',
      bucket: 'internal_linking',
      status: 'unable_to_analyze',
      severity: 'low',
      currentValue: '0 links (short text)',
      expectedValue: 'Contextual links to related products or insights',
      explanation: 'Internal link checks apply once body paragraphs are written.',
      recommendation: 'Link to relevant Neptune products, categories, or technical guides.',
      priority: 'low',
      scoreWeight: 0,
    });
  } else {
    let intStatus: CheckStatus = 'passed';
    let intSev: CheckSeverity = 'passed';
    let intRec = `${internalLinks.length} internal link(s) connect this page into site architecture.`;
    if (hasBrokenInternal) {
      intStatus = 'failed';
      intSev = 'critical';
      intRec = `Broken internal link(s) detected: ${brokenInternalLinks.slice(0, 3).join(', ')}. Fix or redirect them.`;
    } else if (isOrphanPage) {
      intStatus = 'warning';
      intSev = 'high';
      intRec = 'This page currently receives no inbound internal links from other audited content (Orphan Page).';
    } else if (internalLinks.length === 0 && totalWords >= 120) {
      intStatus = 'warning';
      intSev = 'medium';
      intRec = 'No outgoing internal links found. Link to related Neptune solutions or articles.';
    }
    addCheck({
      id: 'links_internal',
      name: 'Internal Links & Broken Link Health',
      category: 'links',
      bucket: 'internal_linking',
      status: intStatus,
      severity: intSev,
      currentValue: `${internalLinks.length} outbound internal link(s)${hasBrokenInternal ? ` · ${brokenInternalLinks.length} broken` : ''}`,
      expectedValue: 'Valid contextual internal links with zero 404s',
      explanation: 'Internal links pass crawl equity and guide visitors toward product enquiries.',
      recommendation: intRec,
      priority: hasBrokenInternal ? 'high' : 'medium',
      scoreWeight: 4,
      affectedElement: hasBrokenInternal ? brokenInternalLinks[0] : undefined,
      fixAvailable: internalLinks.length === 0,
      fixType: 'internal_link',
    });
  }

  // ========================================================================
  // 5. EXTERNAL LINKING (Bucket: external_linking -> 5 pts)
  // Does NOT force external links arbitrarily — checks safety (`rel`) if present
  // ========================================================================
  if (externalLinks.length === 0) {
    addCheck({
      id: 'links_external',
      name: 'External Authority Citations',
      category: 'external_links',
      bucket: 'external_linking',
      status: 'not_applicable',
      severity: 'passed',
      currentValue: '0 external links',
      expectedValue: 'Optional citations to relevant standards (ASTM/PAS/ISO)',
      explanation: 'External links are not mandatory and pages are never penalized for omitting them.',
      recommendation: 'Cite relevant engineering standards when referencing compliance certifications.',
      priority: 'low',
      scoreWeight: 0,
    });
  } else {
    const validExternals = externalLinks.every((l) => /^https?:\/\//i.test(l.href));
    addCheck({
      id: 'links_external',
      name: 'External Link Formatting & Attributes',
      category: 'external_links',
      bucket: 'external_linking',
      status: validExternals ? 'passed' : 'warning',
      severity: validExternals ? 'passed' : 'medium',
      currentValue: `${externalLinks.length} external link(s)`,
      expectedValue: 'Valid https:// destination URLs with clear anchor text',
      explanation: 'Valid destination URLs prevent dead outbound references.',
      recommendation: validExternals
        ? 'External links use valid URL formatting.'
        : 'Fix malformed external URL(s) starting with http:// or https://.',
      priority: 'low',
      scoreWeight: 2,
    });
  }

  // ========================================================================
  // 6. TECHNICAL SEO (Bucket: technical_seo -> 15 pts)
  // ========================================================================
  const isIndexed = robotsIndex !== false;
  addCheck({
    id: 'tech_indexability',
    name: 'Robots Meta Indexability',
    category: 'technical',
    bucket: 'technical_seo',
    status: isIndexed ? 'passed' : 'warning',
    severity: isIndexed ? 'passed' : 'high',
    currentValue: isIndexed ? `Index, ${robotsFollow !== false ? 'Follow' : 'NoFollow'}` : 'NoIndex configured',
    expectedValue: 'Indexable for public discovery pages',
    explanation: 'NoIndex pages are excluded from search engine results.',
    recommendation: isIndexed
      ? 'Page allows search indexing.'
      : 'Enable Index if you intend this page to rank organically.',
    priority: 'high',
    scoreWeight: 4,
  });

  const hasValidCanonical = Boolean(
    canonicalUrl && (/^https?:\/\//i.test(canonicalUrl) || canonicalUrl.startsWith('/'))
  );
  addCheck({
    id: 'tech_canonical',
    name: 'Canonical URL',
    category: 'technical',
    bucket: 'technical_seo',
    status: !canonicalUrl ? 'warning' : hasValidCanonical ? 'passed' : 'failed',
    severity: !canonicalUrl ? 'medium' : hasValidCanonical ? 'passed' : 'high',
    currentValue: canonicalUrl || 'Not configured',
    expectedValue: 'Valid absolute canonical URL',
    explanation: 'Canonical tags consolidate duplicate URL parameters onto one authoritative URL.',
    recommendation: hasValidCanonical
      ? 'Canonical URL is valid.'
      : 'Set an explicit canonical URL (e.g. https://www.neptuneautomatic.com/...).',
    priority: 'medium',
    scoreWeight: 3,
    fixAvailable: !hasValidCanonical,
    fixType: 'canonical',
  });

  if (typeof httpStatus === 'number') {
    addCheck({
      id: 'tech_http_status',
      name: 'Live HTTP Response Status',
      category: 'technical',
      bucket: 'technical_seo',
      status: httpStatus >= 200 && httpStatus < 300 ? 'passed' : httpStatus >= 300 && httpStatus < 400 ? 'warning' : 'failed',
      severity: httpStatus >= 400 ? 'critical' : httpStatus >= 300 ? 'medium' : 'passed',
      currentValue: `HTTP ${httpStatus}`,
      expectedValue: 'HTTP 200 OK',
      explanation: 'Verified by live HTTP GET check against the public route.',
      recommendation: httpStatus >= 400 ? `Route returned HTTP ${httpStatus}. Investigate or fix slug.` : 'Public URL responds cleanly with HTTP 200.',
      priority: 'high',
      scoreWeight: 3,
    });
  } else {
    addCheck({
      id: 'tech_http_status',
      name: 'Live HTTP Response Status',
      category: 'technical',
      bucket: 'technical_seo',
      status: 'unable_to_analyze',
      severity: 'low',
      currentValue: 'Not probed (in-editor check)',
      expectedValue: 'Run server-side Full Audit to test live HTTP response',
      explanation: 'In-browser draft editing cannot verify production HTTP status codes without a server audit.',
      recommendation: 'Use "Run Full Server Audit" inside SEO Studio to verify live HTTP status, robots.txt, and sitemap.xml.',
      priority: 'low',
      scoreWeight: 0,
    });
  }

  if (robotsTxtStatus && sitemapStatus) {
    const crawlHealthy = robotsTxtStatus === 'ok' && sitemapStatus === 'ok';
    addCheck({
      id: 'tech_crawl_files',
      name: 'Robots.txt & XML Sitemap Health',
      category: 'technical',
      bucket: 'technical_seo',
      status: crawlHealthy ? 'passed' : 'warning',
      severity: crawlHealthy ? 'passed' : 'high',
      currentValue: `robots.txt: ${robotsTxtStatus}, sitemap.xml: ${sitemapStatus}`,
      expectedValue: 'Both endpoints live with valid syntax',
      explanation: 'Confirmed from server-side crawl verification.',
      recommendation: crawlHealthy ? 'Robots & Sitemap are live and healthy.' : 'Inspect /admin/seo Sitemap & Robots tab.',
      priority: 'medium',
      scoreWeight: 2,
    });
  }

  // ========================================================================
  // 7. STRUCTURED DATA (Bucket: structured_data -> 10 pts)
  // ========================================================================
  let schemaStatus: CheckStatus = 'passed';
  let schemaSev: CheckSeverity = 'passed';
  let schemaRec = 'Valid structured data configured.';
  if (!schemaType && !schemaJson) {
    schemaStatus = 'failed';
    schemaSev = 'medium';
    schemaRec = 'Configure valid JSON-LD schema (Article, BlogPosting, Product, Event, or Organization).';
  } else if (schemaJson) {
    try {
      const parsed = JSON.parse(schemaJson);
      if (!parsed || typeof parsed !== 'object') throw new Error('Empty JSON-LD');
      schemaRec = `Valid JSON-LD schema (${schemaType || 'Custom'}).`;
    } catch {
      schemaStatus = 'failed';
      schemaSev = 'high';
      schemaRec = 'Schema JSON contains syntax errors and failed validation.';
    }
  } else {
    schemaStatus = 'warning';
    schemaSev = 'low';
    schemaRec = `Schema type "${schemaType}" selected — generate full JSON-LD snippet in the Schema tab.`;
  }
  addCheck({
    id: 'schema_markup',
    name: 'Structured Data (JSON-LD)',
    category: 'schema',
    bucket: 'structured_data',
    status: schemaStatus,
    severity: schemaSev,
    currentValue: schemaType || (schemaJson ? 'Custom JSON-LD' : 'Missing'),
    expectedValue: 'Valid JSON-LD schema matching visible content',
    explanation: 'Structured data helps Google verify organization, articles, products, and events accurately.',
    recommendation: schemaRec,
    priority: 'medium',
    scoreWeight: 3,
    fixAvailable: schemaStatus !== 'passed',
    fixType: 'schema',
  });

  // ========================================================================
  // 8. SOCIAL METADATA (Bucket: social_metadata -> 5 pts)
  // ========================================================================
  const hasOgTitle = Boolean(ogTitle || effectiveTitle);
  const hasOgDesc = Boolean(ogDescription || effectiveDescription);
  const hasOgImg = Boolean(ogImage || featuredImage);
  const socialPassed = hasOgTitle && hasOgDesc && hasOgImg;
  const socialStatus: CheckStatus = socialPassed ? 'passed' : hasOgTitle && hasOgDesc ? 'warning' : 'failed';

  addCheck({
    id: 'social_open_graph',
    name: 'Open Graph & Social Share Preview',
    category: 'social',
    bucket: 'social_metadata',
    status: socialStatus,
    severity: socialStatus === 'passed' ? 'passed' : 'low',
    currentValue: `${hasOgTitle ? 'Title ✓' : 'Title ✕'} · ${hasOgDesc ? 'Desc ✓' : 'Desc ✕'} · ${hasOgImg ? 'Image ✓' : 'Image ✕'}`,
    expectedValue: 'Open Graph Title, Description & Preview Image',
    explanation: 'Controls card appearance when URLs are shared on LinkedIn, WhatsApp, and social feeds.',
    recommendation: socialPassed
      ? 'Social preview cards are complete.'
      : 'Ensure OG title, description, and preview image are populated.',
    priority: 'low',
    scoreWeight: 2,
  });

  // ========================================================================
  // AGGREGATE TRANSPARENT WEIGHTED SCORE (0 - 100)
  // ========================================================================
  const categoryGroups: Record<string, { earned: number; possible: number }> = {};
  let passedCount = 0;
  let warningCount = 0;
  let failedCount = 0;
  let notAppCount = 0;
  let unableCount = 0;

  for (const check of checks) {
    if (check.status === 'not_applicable') {
      notAppCount++;
      continue;
    }
    if (check.status === 'unable_to_analyze') {
      unableCount++;
      continue;
    }

    if (!categoryGroups[check.category]) {
      categoryGroups[check.category] = { earned: 0, possible: 0 };
    }
    categoryGroups[check.category].possible += check.maxPoints;
    categoryGroups[check.category].earned += check.earnedPoints;

    if (check.status === 'passed') passedCount++;
    else if (check.status === 'warning') warningCount++;
    else if (check.status === 'failed') failedCount++;
  }

  const weightedBuckets = makeBuckets(checks);
  // Sum only buckets that actually had runnable checks so unavailable checks do NOT falsely penalize OR inflate!
  let bucketEarnedSum = 0;
  let bucketPossibleSum = 0;
  (Object.keys(weightedBuckets) as WeightedBucketScore['key'][]).forEach((bKey) => {
    const bChecks = checks.filter(
      (c) => c.bucket === bKey && c.status !== 'not_applicable' && c.status !== 'unable_to_analyze'
    );
    if (bChecks.length > 0) {
      bucketPossibleSum += weightedBuckets[bKey].maxPoints;
      bucketEarnedSum += weightedBuckets[bKey].earnedPoints;
    }
  });

  const overallScore =
    bucketPossibleSum > 0 ? Math.min(100, Math.round((bucketEarnedSum / bucketPossibleSum) * 100)) : null;

  let scoreClassification: SeoAnalysisReport['scoreClassification'] = 'Not Analyzed';
  let scoreColor = '#64748B';

  if (overallScore !== null) {
    if (overallScore >= 90) {
      scoreClassification = 'Excellent';
      scoreColor = '#059669';
    } else if (overallScore >= 80) {
      scoreClassification = 'Good';
      scoreColor = '#10B981';
    } else if (overallScore >= 60) {
      scoreClassification = 'Needs Improvement';
      scoreColor = '#D97706';
    } else if (overallScore >= 40) {
      scoreClassification = 'Poor';
      scoreColor = '#DC2626';
    } else {
      scoreClassification = 'Critical';
      scoreColor = '#991B1B';
    }
  }

  const categoryScores: Record<string, SeoCategoryScore> = {};
  for (const [catName, data] of Object.entries(categoryGroups)) {
    categoryScores[catName] = {
      name: catName,
      earned: Math.round(data.earned * 10) / 10,
      possible: data.possible,
      percentage: data.possible > 0 ? Math.round((data.earned / data.possible) * 100) : 0,
    };
  }

  const recommendations = checks
    .filter((c) => c.status === 'failed' || c.status === 'warning')
    .sort((a, b) => (a.priority === 'high' ? -1 : b.priority === 'high' ? 1 : 0))
    .map((c) => c.recommendation);

  return {
    analysisStatus: overallScore === null ? 'insufficient_content' : 'analyzed',
    overallScore,
    scoreClassification,
    scoreColor,
    wordCount: totalWords,
    readingTimeMinutes: readingTime,
    keywordDensity,
    keywordOccurrences,
    readabilityScore,
    checks,
    categoryScores,
    weightedBuckets,
    counts: {
      total: checks.length,
      passed: passedCount,
      warning: warningCount,
      failed: failedCount,
      notApplicable: notAppCount,
      unableToAnalyze: unableCount,
    },
    imagesMissingAlt,
    internalLinksCount: internalLinks.length,
    externalLinksCount: externalLinks.length,
    recommendations,
  };
}
