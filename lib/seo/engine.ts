// ============================================================================
// NEPTUNE AUTOMATIC — ADVANCED ON-PAGE SEO ANALYSIS & SCORING ENGINE
// Deterministic, weighted SEO scoring inspired by Rank Math & Yoast SEO
// ============================================================================

export type ContentType = 'page' | 'post' | 'product' | 'product_category' | 'blog_category';

export type CheckStatus = 'passed' | 'warning' | 'failed' | 'not_applicable';

export interface SeoCheck {
  id: string;
  name: string;
  category: 'keyword' | 'title' | 'description' | 'url' | 'content' | 'headings' | 'readability' | 'links' | 'images' | 'technical' | 'schema' | 'social';
  status: CheckStatus;
  currentValue: string;
  expectedValue: string;
  explanation: string;
  recommendation: string;
  priority: 'high' | 'medium' | 'low';
  scoreWeight: number; // weight within category
}

export interface SeoCategoryScore {
  name: string;
  earned: number;
  possible: number;
  percentage: number;
}

export interface SeoAnalysisReport {
  overallScore: number; // 0-100
  scoreClassification: 'Excellent' | 'Good' | 'Needs Improvement' | 'Poor' | 'Critical';
  scoreColor: string;
  wordCount: number;
  readingTimeMinutes: number;
  keywordDensity: number;
  keywordOccurrences: number;
  readabilityScore: number; // 0-100
  checks: SeoCheck[];
  categoryScores: Record<string, SeoCategoryScore>;
  counts: {
    total: number;
    passed: number;
    warning: number;
    failed: number;
    notApplicable: number;
  };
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
}

// ----------------------------------------------------------------------------
// Helper Text Utilities
// ----------------------------------------------------------------------------

function stripHtml(html: string = ''): string {
  const safe = html || '';
  return safe.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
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

function extractImages(html: string = ''): { src: string; alt: string }[] {
  const safe = html || '';
  const images: { src: string; alt: string }[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    const fullTag = match[0];
    const src = match[1];
    const altMatch = fullTag.match(/alt=["']([^"']*)["']/i);
    const alt = altMatch ? altMatch[1] : '';
    images.push({ src, alt });
  }
  return images;
}

function extractLinks(html: string = ''): { href: string; text: string; isInternal: boolean }[] {
  const safe = html || '';
  const links: { href: string; text: string; isInternal: boolean }[] = [];
  const regex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    const href = match[1];
    const text = stripHtml(match[2]);
    const isInternal = href.startsWith('/') || href.includes('neptuneautomatic.com') || href.startsWith('#');
    links.push({ href, text, isInternal });
  }
  return links;
}

function countWords(text: string): number {
  if (!text) return 0;
  const safe = String(text || '');
  const words = safe.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

function countOccurrences(text: string, term: string): number {
  if (!text || !term) return 0;
  const safe = String(text || '');
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
  const matches = safe.match(regex);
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

function calculateFleschReadingEase(text: string): number {
  const safe = String(text || '');
  const words = safe.trim().split(/\s+/).filter(Boolean);
  if (words.length < 5) return 80;

  const sentences = text.split(/[.!?]+/).filter(Boolean);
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

  // Formula: 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)
  const score = 206.835 - 1.015 * (numWords / numSentences) - 84.6 * (syllables / numWords);
  return Math.min(100, Math.max(0, Math.round(score)));
}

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
    robotsIndex = true,
    robotsFollow = true,
    ogTitle = '',
    ogDescription = '',
    ogImage = '',
    schemaType = '',
    schemaJson = '',
  } = input;

  const checks: SeoCheck[] = [];
  const effectiveTitle = String(seoTitle || title || '').trim();
  const effectiveDescription = String(metaDescription || description || '').trim();
  const plainContent = stripHtml(contentHtml || '');
  const totalWords = countWords(plainContent);
  const keyword = String(focusKeyword || '').trim().toLowerCase();
  const headings = extractHeadings(contentHtml);
  const images = extractImages(contentHtml);
  if (featuredImage) {
    images.unshift({ src: featuredImage, alt: effectiveTitle });
  }
  const links = extractLinks(contentHtml);
  const readabilityScore = calculateFleschReadingEase(plainContent);
  const readingTime = Math.max(1, Math.ceil(totalWords / 200));

  // Keyword metrics
  const keywordOccurrences = keyword ? countOccurrences(plainContent, keyword) : 0;
  const keywordDensity = totalWords > 0 && keyword ? parseFloat(((keywordOccurrences / totalWords) * 100).toFixed(2)) : 0;

  // ========================================================================
  // 1. FOCUS KEYWORD OPTIMIZATION
  // ========================================================================
  if (!keyword) {
    checks.push({
      id: 'kw_configured',
      name: 'Primary Focus Keyword Configured',
      category: 'keyword',
      status: 'failed',
      currentValue: 'None provided',
      expectedValue: 'Target 1-4 word primary keyword',
      explanation: 'A primary focus keyword directs search engines to understand the exact topic and search intent of the page.',
      recommendation: 'Specify a primary focus keyword that your target customers use when searching.',
      priority: 'high',
      scoreWeight: 3,
    });
  } else {
    checks.push({
      id: 'kw_configured',
      name: 'Primary Focus Keyword Configured',
      category: 'keyword',
      status: 'passed',
      currentValue: `"${keyword}"`,
      expectedValue: 'Target focus keyword configured',
      explanation: 'Target focus keyword is set and driving on-page analysis.',
      recommendation: 'Maintain primary keyword alignment with search intent.',
      priority: 'high',
      scoreWeight: 3,
    });

    // In SEO Title
    const kwInTitle = effectiveTitle.toLowerCase().includes(keyword);
    checks.push({
      id: 'kw_in_title',
      name: 'Focus Keyword in SEO Title',
      category: 'keyword',
      status: kwInTitle ? 'passed' : 'failed',
      currentValue: kwInTitle ? 'Found in title' : 'Missing from title',
      expectedValue: `Include "${keyword}" in the title`,
      explanation: 'The title tag is one of the strongest on-page ranking signals. Having the keyword in the title is essential.',
      recommendation: `Add "${keyword}" towards the front of your SEO title for maximum click-through rates.`,
      priority: 'high',
      scoreWeight: 4,
    });

    // In Meta Description
    const kwInDesc = effectiveDescription.toLowerCase().includes(keyword);
    checks.push({
      id: 'kw_in_desc',
      name: 'Focus Keyword in Meta Description',
      category: 'keyword',
      status: kwInDesc ? 'passed' : 'warning',
      currentValue: kwInDesc ? 'Found in description' : 'Missing in description',
      expectedValue: `Include "${keyword}" naturally in description`,
      explanation: 'Google bolds searched keywords in search snippet descriptions, increasing CTR.',
      recommendation: `Include "${keyword}" naturally inside the meta description with a clear call-to-action.`,
      priority: 'medium',
      scoreWeight: 3,
    });

    // In URL Slug
    const kwInSlug = slug.toLowerCase().includes(keyword.replace(/\s+/g, '-'));
    checks.push({
      id: 'kw_in_slug',
      name: 'Focus Keyword in URL Slug',
      category: 'keyword',
      status: kwInSlug ? 'passed' : 'warning',
      currentValue: kwInSlug ? 'Found in URL slug' : 'Missing in URL slug',
      expectedValue: `Include "${keyword.replace(/\s+/g, '-')}" in slug`,
      explanation: 'A clean, keyword-rich URL confirms content relevance to users and search bots.',
      recommendation: `Incorporate the primary keyword into the permalink URL slug.`,
      priority: 'medium',
      scoreWeight: 2,
    });

    // In First 10% / Introduction
    const first10Percent = plainContent.slice(0, Math.max(300, Math.floor(plainContent.length * 0.15))).toLowerCase();
    const kwInIntro = first10Percent.includes(keyword);
    checks.push({
      id: 'kw_in_intro',
      name: 'Focus Keyword in Introduction',
      category: 'keyword',
      status: kwInIntro ? 'passed' : totalWords < 50 ? 'warning' : 'failed',
      currentValue: kwInIntro ? 'Found in first 10%' : 'Not found early in text',
      expectedValue: `Introduce "${keyword}" in the opening paragraph`,
      explanation: 'Early keyword placement establishes topical context immediately for both readers and search engine crawlers.',
      recommendation: `Mention "${keyword}" within the first two sentences or opening paragraph.`,
      priority: 'high',
      scoreWeight: 3,
    });

    // Keyword Density Check
    let densityStatus: CheckStatus = 'passed';
    let densityNote = `${keywordDensity}% (${keywordOccurrences} times in ${totalWords} words)`;
    let densityRec = 'Keyword density is healthy (0.5% - 2.5%).';

    if (totalWords < 50) {
      densityStatus = 'warning';
      densityRec = 'Add more body content to establish meaningful keyword density.';
    } else if (keywordDensity < 0.3) {
      densityStatus = 'warning';
      densityRec = `Keyword density is low (${keywordDensity}%). Mention "${keyword}" more throughout the body text.`;
    } else if (keywordDensity > 3.0) {
      densityStatus = 'failed';
      densityRec = `Keyword density is too high (${keywordDensity}%). Risk of keyword stuffing. Reduce occurrences to below 2.5%.`;
    }
    checks.push({
      id: 'kw_density',
      name: 'Keyword Density & Distribution',
      category: 'keyword',
      status: densityStatus,
      currentValue: densityNote,
      expectedValue: '0.5% – 2.5% natural density',
      explanation: 'Maintaining a natural keyword density prevents keyword stuffing penalties while signaling topical relevance.',
      recommendation: densityRec,
      priority: 'high',
      scoreWeight: 3,
    });
  }

  // ========================================================================
  // 2. SEO TITLE OPTIMIZATION
  // ========================================================================
  const titleLen = effectiveTitle.length;
  const titlePixelWidth = estimatePixelWidth(effectiveTitle);

  let titleLenStatus: CheckStatus = 'passed';
  let titleLenRec = 'Title length is in the optimal range.';
  if (titleLen === 0) {
    titleLenStatus = 'failed';
    titleLenRec = 'Specify an SEO title for this page.';
  } else if (titleLen < 30) {
    titleLenStatus = 'warning';
    titleLenRec = `SEO title is too short (${titleLen} characters). Expand to 50-60 characters for better CTR.`;
  } else if (titleLen > 65 || titlePixelWidth > 580) {
    titleLenStatus = 'warning';
    titleLenRec = `SEO title may be truncated by Google (${titleLen} chars / ~${titlePixelWidth}px). Aim for under 60 characters (~580px).`;
  }
  checks.push({
    id: 'title_length',
    name: 'SEO Title Length & Pixel Width',
    category: 'title',
    status: titleLenStatus,
    currentValue: `${titleLen} characters (~${titlePixelWidth}px)`,
    expectedValue: '50–60 characters (Max 580px width)',
    explanation: 'Google typically displays the first 50–60 characters (approx. 580 pixels) of a title tag before truncating with an ellipsis.',
    recommendation: titleLenRec,
    priority: 'high',
    scoreWeight: 4,
  });

  const hasBrand = effectiveTitle.toLowerCase().includes('neptune');
  checks.push({
    id: 'title_branding',
    name: 'Brand Name in Title',
    category: 'title',
    status: hasBrand ? 'passed' : 'warning',
    currentValue: hasBrand ? 'Brand included' : 'Brand name missing',
    expectedValue: 'Include "| Neptune Automatic" at the end',
    explanation: 'Including brand name builds trust in SERPs and reinforces domain authority.',
    recommendation: 'Append "| Neptune Automatic" to the end of the title if space permits.',
    priority: 'low',
    scoreWeight: 1,
  });

  // ========================================================================
  // 3. META DESCRIPTION OPTIMIZATION
  // ========================================================================
  const descLen = effectiveDescription.length;
  const descPixelWidth = estimatePixelWidth(effectiveDescription);

  let descStatus: CheckStatus = 'passed';
  let descRec = 'Meta description length is optimal.';
  if (descLen === 0) {
    descStatus = 'failed';
    descRec = 'Write a concise meta description summarizing the page value.';
  } else if (descLen < 80) {
    descStatus = 'warning';
    descRec = `Meta description is short (${descLen} characters). Aim for 130-160 characters for complete SERP snippets.`;
  } else if (descLen > 165 || descPixelWidth > 960) {
    descStatus = 'warning';
    descRec = `Meta description exceeds Google limit (${descLen} characters / ~${descPixelWidth}px). Shorten to 155 characters.`;
  }
  checks.push({
    id: 'desc_length',
    name: 'Meta Description Length',
    category: 'description',
    status: descStatus,
    currentValue: `${descLen} characters (~${descPixelWidth}px)`,
    expectedValue: '120–160 characters (Max 960px width)',
    explanation: 'Search engines display snippets around 120–160 characters on desktop and mobile.',
    recommendation: descRec,
    priority: 'high',
    scoreWeight: 3,
  });

  const hasCta = /call|contact|quote|request|discover|explore|learn|view|order|get|read|enquire/i.test(effectiveDescription);
  checks.push({
    id: 'desc_cta',
    name: 'Call-To-Action (CTA) in Description',
    category: 'description',
    status: hasCta ? 'passed' : 'warning',
    currentValue: hasCta ? 'CTA phrase detected' : 'No action verb found',
    expectedValue: 'Include an action verb like "Request a quote" or "Explore specifications"',
    explanation: 'A compelling action verb invites searchers to click through to your page.',
    recommendation: 'Add a clear call-to-action like "Get a direct quote from Neptune Automatic today".',
    priority: 'low',
    scoreWeight: 1,
  });

  // ========================================================================
  // 4. URL & PERMALINK OPTIMIZATION
  // ========================================================================
  const isSlugLowercase = slug === slug.toLowerCase();
  const hasNoSpacesOrSpecial = /^[a-z0-9-]+$/.test(slug);
  const slugLength = slug.length;

  let urlStatus: CheckStatus = 'passed';
  let urlRec = 'URL slug is clean, readable, and SEO-friendly.';
  if (!slug) {
    urlStatus = 'failed';
    urlRec = 'URL slug is missing.';
  } else if (!isSlugLowercase || !hasNoSpacesOrSpecial) {
    urlStatus = 'warning';
    urlRec = 'Use only lowercase letters, numbers, and hyphens in URL slugs.';
  } else if (slugLength > 65) {
    urlStatus = 'warning';
    urlRec = `URL slug is relatively long (${slugLength} characters). Keep under 50 characters for better readability.`;
  }
  checks.push({
    id: 'url_slug_format',
    name: 'URL Slug Format & Length',
    category: 'url',
    status: urlStatus,
    currentValue: slug || 'Empty',
    expectedValue: 'Short, hyphen-separated, lowercase string',
    explanation: 'Concise, clean URLs are easier for users to share and for search engines to crawl.',
    recommendation: urlRec,
    priority: 'medium',
    scoreWeight: 2,
  });

  // ========================================================================
  // 5. CONTENT QUALITY & LENGTH
  // ========================================================================
  let targetWordCount = 300;
  if (contentType === 'post') targetWordCount = 600;
  else if (contentType === 'product') targetWordCount = 200;
  else if (contentType === 'page') targetWordCount = 350;
  else if (contentType.includes('category')) targetWordCount = 100;

  let wordStatus: CheckStatus = 'passed';
  let wordRec = `Content length (${totalWords} words) meets target for ${contentType.replace('_', ' ')}.`;
  if (totalWords === 0) {
    wordStatus = 'failed';
    wordRec = 'Content is empty. Add comprehensive body text.';
  } else if (totalWords < targetWordCount) {
    wordStatus = 'warning';
    wordRec = `Word count (${totalWords} words) is below recommended minimum (${targetWordCount} words) for this content type.`;
  }
  checks.push({
    id: 'content_length',
    name: 'Content Depth & Word Count',
    category: 'content',
    status: wordStatus,
    currentValue: `${totalWords} words (~${readingTime} min read)`,
    expectedValue: `Minimum ${targetWordCount} words for ${contentType.replace('_', ' ')}`,
    explanation: 'In-depth, comprehensive content typically ranks higher and answers user queries thoroughly.',
    recommendation: wordRec,
    priority: 'high',
    scoreWeight: 4,
  });

  // Placeholder check
  const hasPlaceholder = /lorem ipsum|sample text|todo|placeholder|test text/i.test(plainContent);
  checks.push({
    id: 'content_placeholders',
    name: 'No Dummy / Placeholder Text',
    category: 'content',
    status: hasPlaceholder ? 'failed' : 'passed',
    currentValue: hasPlaceholder ? 'Placeholder detected' : 'Clean original text',
    expectedValue: 'Zero dummy/lorem ipsum text',
    explanation: 'Draft placeholder copy undermines search quality rating and user trust.',
    recommendation: hasPlaceholder ? 'Remove all "Lorem ipsum" and placeholder text before publishing.' : 'No placeholder text detected.',
    priority: 'high',
    scoreWeight: 2,
  });

  // ========================================================================
  // 6. HEADING STRUCTURE OPTIMIZATION
  // ========================================================================
  const h1Count = headings.filter((h) => h.level === 1).length;
  const h2Count = headings.filter((h) => h.level === 2).length;
  const h3Count = headings.filter((h) => h.level === 3).length;

  let h1Status: CheckStatus = 'passed';
  let h1Rec = 'Heading 1 structure is properly configured.';
  // Note: On pages where title serves as the main template H1, 0 or 1 in body is normal
  if (h1Count > 1) {
    h1Status = 'warning';
    h1Rec = `Found ${h1Count} H1 tags in content. Each page should have only 1 main H1 heading.`;
  }
  checks.push({
    id: 'heading_h1',
    name: 'Single H1 Heading Presence',
    category: 'headings',
    status: h1Status,
    currentValue: `${h1Count} H1 tag(s) in body`,
    expectedValue: 'Exactly 1 H1 heading per page',
    explanation: 'The H1 tag identifies the main subject of the document. Having multiple H1 tags can confuse search engines.',
    recommendation: h1Rec,
    priority: 'high',
    scoreWeight: 3,
  });

  let h2Status: CheckStatus = 'passed';
  if (totalWords > 250 && h2Count === 0) {
    h2Status = 'warning';
  }
  checks.push({
    id: 'heading_subheadings',
    name: 'Subheading Organization (H2 / H3)',
    category: 'headings',
    status: h2Status,
    currentValue: `${h2Count} H2s, ${h3Count} H3s`,
    expectedValue: 'Content broken into topical H2 / H3 sections',
    explanation: 'Subheadings break up lengthy paragraphs, making content skimmable for readers and clear for Google to parse.',
    recommendation: h2Count === 0 && totalWords > 250 ? 'Break your text into logical sections using H2 subheadings.' : 'Good use of subheadings.',
    priority: 'medium',
    scoreWeight: 2,
  });

  // ========================================================================
  // 7. READABILITY & USER EXPERIENCE
  // ========================================================================
  let readStatus: CheckStatus = 'passed';
  let readLabel = 'Easy to read';
  if (readabilityScore < 40) {
    readStatus = 'warning';
    readLabel = 'Difficult / Academic';
  } else if (readabilityScore < 60) {
    readStatus = 'passed';
    readLabel = 'Standard / Technical B2B';
  } else {
    readStatus = 'passed';
    readLabel = 'Conversational / Accessible';
  }
  checks.push({
    id: 'readability_flesch',
    name: 'Flesch Reading Ease Score',
    category: 'readability',
    status: readStatus,
    currentValue: `${readabilityScore}/100 (${readLabel})`,
    expectedValue: 'Score of 50–75 for standard technical web audience',
    explanation: 'Content that is easy to read retains visitors longer, decreases bounce rates, and improves rank.',
    recommendation: readabilityScore < 40 ? 'Use shorter sentences and simpler sentence structures to improve readability.' : 'Readability level is well-matched to reader audience.',
    priority: 'medium',
    scoreWeight: 2,
  });

  // ========================================================================
  // 8. IMAGE OPTIMIZATION & ALT TEXT
  // ========================================================================
  const totalImgs = images.length;
  const imgsWithAlt = images.filter((img) => img.alt && img.alt.trim().length > 0).length;
  const imgsMissingAlt = totalImgs - imgsWithAlt;

  let imgStatus: CheckStatus = 'passed';
  let imgRec = 'All images have descriptive ALT attributes.';
  if (totalImgs === 0) {
    imgStatus = contentType === 'post' || contentType === 'product' ? 'warning' : 'passed';
    imgRec = 'Consider adding high-quality diagrams, product photos, or infographics.';
  } else if (imgsMissingAlt > 0) {
    imgStatus = 'failed';
    imgRec = `${imgsMissingAlt} of ${totalImgs} images are missing ALT attributes. Add descriptive alt tags for accessibility and Google Image search.`;
  }
  checks.push({
    id: 'image_alt_tags',
    name: 'Image ALT Text Optimization',
    category: 'images',
    status: imgStatus,
    currentValue: `${imgsWithAlt}/${totalImgs} images have ALT text`,
    expectedValue: '100% of images have descriptive ALT text',
    explanation: 'Search engine bots cannot see images; ALT text tells crawlers and screen-readers what the image represents.',
    recommendation: imgRec,
    priority: 'high',
    scoreWeight: 3,
  });

  // ========================================================================
  // 9. INTERNAL & EXTERNAL LINKS
  // ========================================================================
  const internalLinks = links.filter((l) => l.isInternal);
  const externalLinks = links.filter((l) => !l.isInternal);

  let internalStatus: CheckStatus = 'passed';
  if (internalLinks.length === 0 && totalWords > 200) {
    internalStatus = 'warning';
  }
  checks.push({
    id: 'links_internal',
    name: 'Internal Linking Architecture',
    category: 'links',
    status: internalStatus,
    currentValue: `${internalLinks.length} internal links`,
    expectedValue: 'At least 1-3 contextual internal links',
    explanation: 'Internal links distribute PageRank authority across your site and help Google discover related pages.',
    recommendation: internalLinks.length === 0 ? 'Link to related Neptune Automatic products, services, or technical articles.' : 'Good internal linking structure.',
    priority: 'medium',
    scoreWeight: 2,
  });

  checks.push({
    id: 'links_external',
    name: 'External Authority References',
    category: 'links',
    status: 'passed',
    currentValue: `${externalLinks.length} external links`,
    expectedValue: 'Optional external links to authoritative bodies (ISO, IRC, etc.)',
    explanation: 'Linking out to reputable industry standards (e.g. ASTM, MoRTH, ISO) enhances topical credibility.',
    recommendation: externalLinks.length > 0 ? 'Ensure all external links open in a new tab with rel="noopener".' : 'External links are optional but helpful for citations.',
    priority: 'low',
    scoreWeight: 1,
  });

  // ========================================================================
  // 10. TECHNICAL SEO & ROBOTS CONFIGURATION
  // ========================================================================
  const isIndexed = robotsIndex !== false;
  const isFollowed = robotsFollow !== false;

  checks.push({
    id: 'tech_indexability',
    name: 'Search Indexability (Robots Meta)',
    category: 'technical',
    status: isIndexed ? 'passed' : 'warning',
    currentValue: isIndexed ? 'Index, Follow' : 'NoIndex (Hidden from search)',
    expectedValue: 'Indexable for public visibility',
    explanation: 'Pages marked with "noindex" are intentionally hidden from Google search results.',
    recommendation: isIndexed ? 'Page is correctly configured for search indexing.' : 'Change robots status to Index if this page should receive organic traffic.',
    priority: 'high',
    scoreWeight: 4,
  });

  const hasCanonical = !!canonicalUrl;
  checks.push({
    id: 'tech_canonical',
    name: 'Canonical URL Configuration',
    category: 'technical',
    status: hasCanonical ? 'passed' : 'warning',
    currentValue: hasCanonical ? canonicalUrl : 'Self-referencing default',
    expectedValue: 'Explicit canonical URL to avoid duplicate content',
    explanation: 'Canonical tags prevent duplicate content penalties across dynamic URLs and HTTP/HTTPS variations.',
    recommendation: hasCanonical ? 'Canonical tag is properly defined.' : 'Specify an explicit canonical URL to consolidate ranking signals.',
    priority: 'medium',
    scoreWeight: 2,
  });

  // ========================================================================
  // 11. STRUCTURED DATA & SCHEMA MARKUP
  // ========================================================================
  let schemaStatus: CheckStatus = 'passed';
  let schemaMsg = 'Valid Schema markup detected.';
  if (!schemaType && !schemaJson) {
    schemaStatus = 'warning';
    schemaMsg = `Configure Schema markup (${contentType === 'post' ? 'Article / BlogPosting' : contentType === 'product' ? 'Product & Offer' : 'Organization / WebPage'}) for Google Rich Snippets.`;
  } else if (schemaJson) {
    try {
      JSON.parse(schemaJson);
      schemaMsg = `Configured schema: ${schemaType || 'Custom JSON-LD'}`;
    } catch {
      schemaStatus = 'failed';
      schemaMsg = 'Schema JSON contains invalid JSON syntax errors.';
    }
  } else if (schemaType) {
    schemaMsg = `Schema type selected: ${schemaType}`;
  }

  checks.push({
    id: 'schema_markup',
    name: 'Google Rich Snippet Schema Markup',
    category: 'schema',
    status: schemaStatus,
    currentValue: schemaType || (schemaJson ? 'Custom JSON-LD' : 'None configured'),
    expectedValue: 'Valid JSON-LD schema (Article, Product, Organization, FAQPage, etc.)',
    explanation: 'Schema structured data unlocks rich badges, star ratings, prices, and FAQ accordions in Google search results.',
    recommendation: schemaMsg,
    priority: 'high',
    scoreWeight: 3,
  });

  // ========================================================================
  // 12. SOCIAL SHARING (OPEN GRAPH & TWITTER)
  // ========================================================================
  const hasOgTitle = !!(ogTitle || effectiveTitle);
  const hasOgDesc = !!(ogDescription || effectiveDescription);
  const hasOgImg = !!(ogImage || featuredImage);

  const socialPassed = hasOgTitle && hasOgDesc && hasOgImg;
  checks.push({
    id: 'social_open_graph',
    name: 'OpenGraph & Social Sharing Meta',
    category: 'social',
    status: socialPassed ? 'passed' : 'warning',
    currentValue: socialPassed ? 'Complete (Title, Description, Image)' : 'Partially configured',
    expectedValue: 'OpenGraph Title, Description, and 1200x630 Image',
    explanation: 'Social metadata dictates how links look when shared on LinkedIn, WhatsApp, Facebook, and Twitter/X.',
    recommendation: socialPassed ? 'Social preview cards are fully configured.' : 'Ensure OpenGraph title, description, and preview image are populated.',
    priority: 'low',
    scoreWeight: 1,
  });

  // ========================================================================
  // CALCULATE WEIGHTED CATEGORY & OVERALL SCORE
  // ========================================================================
  const categoryGroups: Record<string, { earned: number; possible: number }> = {};

  let totalEarned = 0;
  let totalPossible = 0;

  let passedCount = 0;
  let warningCount = 0;
  let failedCount = 0;
  let notAppCount = 0;

  for (const check of checks) {
    if (check.status === 'not_applicable') {
      notAppCount++;
      continue;
    }

    if (!categoryGroups[check.category]) {
      categoryGroups[check.category] = { earned: 0, possible: 0 };
    }

    const weight = check.scoreWeight;
    categoryGroups[check.category].possible += weight;
    totalPossible += weight;

    if (check.status === 'passed') {
      passedCount++;
      totalEarned += weight;
      categoryGroups[check.category].earned += weight;
    } else if (check.status === 'warning') {
      warningCount++;
      totalEarned += weight * 0.5; // Warnings earn 50%
      categoryGroups[check.category].earned += weight * 0.5;
    } else if (check.status === 'failed') {
      failedCount++;
      // Earn 0
    }
  }

  const overallScore = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

  let scoreClassification: 'Excellent' | 'Good' | 'Needs Improvement' | 'Poor' | 'Critical' = 'Needs Improvement';
  let scoreColor = '#D97706'; // Orange

  if (overallScore >= 90) {
    scoreClassification = 'Excellent';
    scoreColor = '#059669'; // Green
  } else if (overallScore >= 80) {
    scoreClassification = 'Good';
    scoreColor = '#10B981'; // Light Green
  } else if (overallScore >= 60) {
    scoreClassification = 'Needs Improvement';
    scoreColor = '#D97706'; // Amber / Orange
  } else if (overallScore >= 40) {
    scoreClassification = 'Poor';
    scoreColor = '#DC2626'; // Red
  } else {
    scoreClassification = 'Critical';
    scoreColor = '#991B1B'; // Dark Red
  }

  const categoryScores: Record<string, SeoCategoryScore> = {};
  for (const [catName, data] of Object.entries(categoryGroups)) {
    categoryScores[catName] = {
      name: catName,
      earned: data.earned,
      possible: data.possible,
      percentage: data.possible > 0 ? Math.round((data.earned / data.possible) * 100) : 0,
    };
  }

  // Top recommendations from failed and warning checks
  const recommendations: string[] = checks
    .filter((c) => c.status === 'failed' || c.status === 'warning')
    .sort((a, b) => (a.priority === 'high' ? -1 : 1))
    .map((c) => c.recommendation);

  return {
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
    counts: {
      total: checks.length,
      passed: passedCount,
      warning: warningCount,
      failed: failedCount,
      notApplicable: notAppCount,
    },
    recommendations,
  };
}
