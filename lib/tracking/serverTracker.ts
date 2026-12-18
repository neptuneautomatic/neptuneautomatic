import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { EVENT_REGISTRY, validateEventPayload } from './eventRegistry';

export interface IncomingEvent {
  eventId: string;
  eventName: string;
  eventCategory?: string;
  eventAction?: string;
  eventLabel?: string;
  sessionId: string;
  visitorId: string;
  userId?: string | null;
  userEmail?: string | null;
  pageUrl: string;
  pageTitle?: string;
  referrer?: string;
  elementId?: string;
  elementType?: string;
  elementText?: string;
  timestamp?: string | number;
  metadata?: Record<string, any>;
  deviceType?: string;
  screenWidth?: number;
  screenHeight?: number;
  xPercent?: number;
  yPercent?: number;
}

// Classify traffic source based on referrer and UTMs
export function classifyTrafficSource(referrer?: string | null, utms?: Record<string, string>): string {
  if (utms?.utm_medium) {
    const med = utms.utm_medium.toLowerCase();
    if (['cpc', 'ppc', 'paid', 'ad', 'ads'].includes(med)) return 'paid';
    if (['social', 'social-network', 'sm'].includes(med)) return 'social';
    if (['email', 'newsletter'].includes(med)) return 'email';
    if (['whatsapp', 'chat'].includes(med)) return 'whatsapp';
  }

  if (!referrer || referrer.trim() === '') return 'direct';

  const ref = referrer.toLowerCase();
  if (ref.includes('google.') || ref.includes('bing.') || ref.includes('yahoo.') || ref.includes('duckduckgo.')) {
    return 'organic';
  }
  if (ref.includes('facebook.') || ref.includes('instagram.') || ref.includes('linkedin.') || ref.includes('twitter.') || ref.includes('t.co') || ref.includes('youtube.')) {
    return 'social';
  }
  if (ref.includes('whatsapp.') || ref.includes('wa.me')) {
    return 'whatsapp';
  }
  if (ref.includes('mail.') || ref.includes('outlook.') || ref.includes('gmail.')) {
    return 'email';
  }

  return 'referral';
}

// Parse device, browser, OS from User-Agent
export function parseUserAgent(uaString?: string | null): { deviceType: string; browser: string; os: string } {
  if (!uaString) {
    return { deviceType: 'desktop', browser: 'Unknown', os: 'Unknown' };
  }

  const ua = uaString.toLowerCase();

  // Device
  let deviceType = 'desktop';
  if (/ipad|tablet|playbook|silk/i.test(ua)) {
    deviceType = 'tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|blackberry|phone/i.test(ua)) {
    deviceType = 'mobile';
  }

  // OS
  let os = 'Unknown';
  if (ua.includes('windows')) os = 'Windows';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios')) os = 'iOS';
  else if (ua.includes('macintosh') || ua.includes('mac os')) os = 'macOS';
  else if (ua.includes('linux')) os = 'Linux';

  // Browser
  let browser = 'Unknown';
  if (ua.includes('edg/')) browser = 'Edge';
  else if (ua.includes('chrome/') && !ua.includes('edg/')) browser = 'Chrome';
  else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari';
  else if (ua.includes('firefox/')) browser = 'Firefox';
  else if (ua.includes('opr/') || ua.includes('opera/')) browser = 'Opera';

  return { deviceType, browser, os };
}

// Anonymize IP using one-way cryptographic SHA-256 hash (never store plain IP)
export function anonymizeIp(ip?: string | null): string {
  if (!ip) return 'unknown';
  const salt = process.env.TRACKING_SALT || 'neptune-privacy-salt-2026';
  return crypto.createHash('sha256').update(ip + salt).digest('hex').substring(0, 16);
}

// Cached TrackingSetting lookup (15s TTL) so /admin/analytics?tab=settings controls live tracking
let cachedTrackingSettings: { expiresAt: number; map: Record<string, string> } | null = null;

async function getTrackingSettingsMap(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedTrackingSettings && cachedTrackingSettings.expiresAt > now) {
    return cachedTrackingSettings.map;
  }
  try {
    const rows = await prisma.trackingSetting.findMany();
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value;
    cachedTrackingSettings = { expiresAt: now + 15000, map };
    return map;
  } catch {
    return {};
  }
}

function isPathExcluded(pageUrl: string, excludedCsv?: string): boolean {
  if (!excludedCsv) return false;
  const patterns = excludedCsv
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  for (const pat of patterns) {
    const prefix = pat.replace(/\*+$/, '');
    if (prefix && pageUrl.startsWith(prefix)) return true;
  }
  return false;
}

// Main Ingestion Processor
export async function processEventsBatch(
  events: IncomingEvent[],
  userAgent?: string | null,
  clientIp?: string | null
): Promise<{ processed: number; errors: string[] }> {
  if (!Array.isArray(events) || events.length === 0) {
    return { processed: 0, errors: ['No events provided'] };
  }

  const trackingSettings = await getTrackingSettingsMap();
  if (trackingSettings['tracking_enabled'] === 'false') {
    return { processed: 0, errors: [] };
  }

  const errors: string[] = [];
  let processed = 0;
  const uaInfo = parseUserAgent(userAgent);
  const ipHash = trackingSettings['anonymize_ip'] === 'false' ? 'disabled' : anonymizeIp(clientIp);

  for (const rawEvt of events) {
    const val = validateEventPayload(rawEvt);
    if (!val.valid) {
      errors.push(`Event ${rawEvt.eventName || 'unknown'}: ${val.error}`);
      continue;
    }

    // Reject synthetic/demo/mock visitor or session IDs so only live traffic is persisted
    if (
      /test_demo|demo_|mock_|seed_/i.test(rawEvt.visitorId) ||
      /test_demo|demo_|mock_|seed_/i.test(rawEvt.sessionId)
    ) {
      continue;
    }

    if (isPathExcluded(rawEvt.pageUrl, trackingSettings['excluded_paths'])) {
      continue;
    }

    try {
      const now = rawEvt.timestamp ? new Date(rawEvt.timestamp) : new Date();
      const meta = rawEvt.metadata || {};
      const regDef = EVENT_REGISTRY[rawEvt.eventName];

      const category = rawEvt.eventCategory || regDef?.category || 'interaction';
      const action = rawEvt.eventAction || regDef?.action || 'click';
      const label = rawEvt.eventLabel || (rawEvt.elementText ? rawEvt.elementText.substring(0, 120) : null);
      const isConversion = regDef?.isConversion || rawEvt.eventName === 'form_submit' || rawEvt.eventName === 'ai_lead_capture' || rawEvt.eventName === 'file_download';

      // 1. Resolve or Upsert Visitor
      let visitor = await prisma.visitor.upsert({
        where: { anonymousId: rawEvt.visitorId },
        update: {
          lastSeenAt: now,
          totalEvents: { increment: 1 },
          ...(rawEvt.userId ? { userId: rawEvt.userId } : {}),
          ...(rawEvt.userEmail ? { userEmail: rawEvt.userEmail } : {}),
        },
        create: {
          anonymousId: rawEvt.visitorId,
          userId: rawEvt.userId || null,
          userEmail: rawEvt.userEmail || null,
          visitorType: 'new',
          firstSeenAt: now,
          lastSeenAt: now,
          totalSessions: 1,
          totalEvents: 1,
          deviceType: rawEvt.deviceType || uaInfo.deviceType,
          browser: uaInfo.browser,
          os: uaInfo.os,
          screenWidth: rawEvt.screenWidth || null,
          screenHeight: rawEvt.screenHeight || null,
          initialReferrer: rawEvt.referrer || null,
          initialLandingPage: rawEvt.pageUrl,
          utmSource: meta.utm_source || null,
          utmMedium: meta.utm_medium || null,
          utmCampaign: meta.utm_campaign || null,
          utmTerm: meta.utm_term || null,
          utmContent: meta.utm_content || null,
        },
      });

      // 2. Resolve or Upsert Session
      const trafficSource = classifyTrafficSource(rawEvt.referrer, {
        utm_source: meta.utm_source,
        utm_medium: meta.utm_medium,
        utm_campaign: meta.utm_campaign,
      });

      let session = await prisma.session.upsert({
        where: { sessionId: rawEvt.sessionId },
        update: {
          lastActivityAt: now,
          eventsCount: { increment: 1 },
          ...(rawEvt.eventName === 'page_view' ? { pageViewsCount: { increment: 1 } } : {}),
          exitPage: rawEvt.pageUrl,
          ...(isConversion ? { status: 'converted', isBounce: false } : {}),
        },
        create: {
          sessionId: rawEvt.sessionId,
          visitorId: visitor.id,
          startedAt: now,
          lastActivityAt: now,
          durationSeconds: 0,
          pageViewsCount: rawEvt.eventName === 'page_view' ? 1 : 0,
          eventsCount: 1,
          landingPage: rawEvt.pageUrl,
          exitPage: rawEvt.pageUrl,
          referrer: rawEvt.referrer || null,
          trafficSource,
          utmSource: meta.utm_source || null,
          utmMedium: meta.utm_medium || null,
          utmCampaign: meta.utm_campaign || null,
          utmTerm: meta.utm_term || null,
          utmContent: meta.utm_content || null,
          deviceType: rawEvt.deviceType || uaInfo.deviceType,
          browser: uaInfo.browser,
          os: uaInfo.os,
          screenWidth: rawEvt.screenWidth || null,
          screenHeight: rawEvt.screenHeight || null,
          ipHash,
          status: isConversion ? 'converted' : 'active',
          isBounce: !isConversion,
        },
      });

      // Keep session durationSeconds and isBounce accurate
      const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - session.startedAt.getTime()) / 1000));
      const shouldClearBounce = session.isBounce && (session.pageViewsCount >= 2 || session.eventsCount >= 3 || isConversion);
      if (elapsedSeconds > session.durationSeconds || shouldClearBounce) {
        session = await prisma.session.update({
          where: { id: session.id },
          data: {
            durationSeconds: Math.max(session.durationSeconds, elapsedSeconds),
            ...(shouldClearBounce ? { isBounce: false } : {}),
          },
        });
      }

      // 3. Insert TrackingEvent Record
      const trackingEvt = await prisma.trackingEvent.create({
        data: {
          eventId: rawEvt.eventId || `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          sessionId: session.id,
          visitorId: visitor.id,
          userId: rawEvt.userId || null,
          eventName: rawEvt.eventName,
          eventCategory: category,
          eventAction: action,
          eventLabel: label,
          pageUrl: rawEvt.pageUrl,
          pageTitle: rawEvt.pageTitle || null,
          referrer: rawEvt.referrer || null,
          elementId: rawEvt.elementId || null,
          elementType: rawEvt.elementType || null,
          elementText: rawEvt.elementText ? rawEvt.elementText.substring(0, 250) : null,
          timestamp: now,
          metadataJson: Object.keys(meta).length > 0 ? JSON.stringify(meta) : null,
          deviceType: rawEvt.deviceType || uaInfo.deviceType,
          status: category === 'error' ? 'error' : 'success',
        },
      });

      // 4. Update / Append User Journey
      let journey = await prisma.userJourney.findUnique({
        where: { sessionId: session.id },
      });

      if (!journey) {
        journey = await prisma.userJourney.create({
          data: {
            sessionId: session.id,
            visitorId: visitor.id,
            startedAt: now,
            landingPage: rawEvt.pageUrl,
            exitPage: rawEvt.pageUrl,
            totalSteps: 1,
            pagesVisitedJson: JSON.stringify([rawEvt.pageUrl]),
            eventsSequenceJson: JSON.stringify([
              {
                time: now.toISOString(),
                event: rawEvt.eventName,
                page: rawEvt.pageUrl,
                label: label || rawEvt.eventName,
              },
            ]),
            isConverted: isConversion,
            conversionType: isConversion ? rawEvt.eventName : null,
            status: isConversion ? 'converted' : 'active',
          },
        });
      } else {
        let pages: string[] = [];
        let seq: any[] = [];
        try {
          pages = JSON.parse(journey.pagesVisitedJson);
        } catch {}
        try {
          seq = JSON.parse(journey.eventsSequenceJson);
        } catch {}

        if (!pages.includes(rawEvt.pageUrl)) {
          pages.push(rawEvt.pageUrl);
        }

        // Limit event sequence array to max 50 recent events to prevent unbounded growth
        if (seq.length < 50) {
          seq.push({
            time: now.toISOString(),
            event: rawEvt.eventName,
            page: rawEvt.pageUrl,
            label: label || rawEvt.eventName,
          });
        }

        await prisma.userJourney.update({
          where: { id: journey.id },
          data: {
            exitPage: rawEvt.pageUrl,
            totalSteps: pages.length,
            pagesVisitedJson: JSON.stringify(pages),
            eventsSequenceJson: JSON.stringify(seq),
            isConverted: isConversion ? true : journey.isConverted,
            conversionType: isConversion ? rawEvt.eventName : journey.conversionType,
            status: isConversion ? 'converted' : journey.status,
            endedAt: now,
          },
        });
      }

      // 5. Specialized Event Processing

      // A. Page Visit & Dwell Time
      if (rawEvt.eventName === 'page_view') {
        await prisma.pageVisit.create({
          data: {
            sessionId: session.id,
            visitorId: visitor.id,
            pageUrl: rawEvt.pageUrl,
            pageTitle: rawEvt.pageTitle || null,
            referrer: rawEvt.referrer || null,
            enteredAt: now,
            isEntryPage: session.pageViewsCount <= 1,
            isExitPage: true,
          },
        });
      } else if (rawEvt.eventName === 'page_leave') {
        const lastVisit = await prisma.pageVisit.findFirst({
          where: { sessionId: session.id, pageUrl: rawEvt.pageUrl },
          orderBy: { enteredAt: 'desc' },
        });
        if (lastVisit) {
          await prisma.pageVisit.update({
            where: { id: lastVisit.id },
            data: {
              leftAt: now,
              dwellTimeSeconds: Number(meta.dwellTimeSeconds || 0),
              maxScrollDepth: Number(meta.maxScrollDepth || 0),
            },
          });
        }
      }

      // B. Form Lifecycle (ZERO confidential values collected)
      if (rawEvt.eventName.startsWith('form_')) {
        const formSlug = meta.formSlug || 'general-contact';
        let formRecord = await prisma.formAnalytics.findFirst({
          where: { sessionId: session.id, formSlug },
          orderBy: { startedAt: 'desc' },
        });

        if (!formRecord) {
          formRecord = await prisma.formAnalytics.create({
            data: {
              formSlug,
              sessionId: session.id,
              visitorId: visitor.id,
              pageUrl: rawEvt.pageUrl,
              startedAt: now,
              lastInteractedField: meta.fieldId || null,
              fieldsInteractedJson: meta.fieldId ? JSON.stringify([meta.fieldId]) : JSON.stringify([]),
              isSubmitted: rawEvt.eventName === 'form_submit',
              submittedAt: rawEvt.eventName === 'form_submit' ? now : null,
              isAbandoned: rawEvt.eventName === 'form_abandon',
              abandonedAt: rawEvt.eventName === 'form_abandon' ? now : null,
            },
          });
        } else {
          let fields: string[] = [];
          try {
            fields = formRecord.fieldsInteractedJson ? JSON.parse(formRecord.fieldsInteractedJson) : [];
          } catch {}

          if (meta.fieldId && !fields.includes(meta.fieldId)) {
            fields.push(meta.fieldId);
          }

          const isSub = rawEvt.eventName === 'form_submit' || formRecord.isSubmitted;
          const isAb = rawEvt.eventName === 'form_abandon';
          const timeToComplete = isSub ? Math.max(1, Math.floor((now.getTime() - formRecord.startedAt.getTime()) / 1000)) : null;

          await prisma.formAnalytics.update({
            where: { id: formRecord.id },
            data: {
              lastInteractedField: meta.fieldId || formRecord.lastInteractedField,
              fieldsInteractedJson: JSON.stringify(fields),
              isSubmitted: isSub,
              submittedAt: isSub ? (formRecord.submittedAt || now) : null,
              isAbandoned: isAb ? true : isSub ? false : formRecord.isAbandoned,
              abandonedAt: isAb ? now : null,
              timeToCompleteSeconds: timeToComplete || formRecord.timeToCompleteSeconds,
              validationErrorsCount: rawEvt.eventName === 'form_validation_error' ? formRecord.validationErrorsCount + 1 : formRecord.validationErrorsCount,
            },
          });
        }
      }

      // C. Search Analytics
      if (rawEvt.eventName === 'search_query' && meta.queryText) {
        // Redact any accidental credit cards or phone numbers in search string
        const safeQuery = String(meta.queryText).replace(/\b\d{10,16}\b/g, '[REDACTED]').substring(0, 150).trim();
        await prisma.searchAnalytics.create({
          data: {
            sessionId: session.id,
            visitorId: visitor.id,
            queryText: safeQuery,
            resultCount: Number(meta.resultCount || 0),
            isZeroResult: Number(meta.resultCount || 0) === 0,
            pageUrl: rawEvt.pageUrl,
          },
        });
      } else if (rawEvt.eventName === 'search_result_click' && meta.queryText) {
        const lastSearch = await prisma.searchAnalytics.findFirst({
          where: { sessionId: session.id },
          orderBy: { createdAt: 'desc' },
        });
        if (lastSearch) {
          await prisma.searchAnalytics.update({
            where: { id: lastSearch.id },
            data: {
              clickedTargetId: meta.targetUrl || meta.clickedTargetId,
              clickedPosition: Number(meta.resultPosition || 1),
              isConverted: true,
            },
          });
        }
      }

      // D. Click Heatmap Coordinates
      if (typeof rawEvt.xPercent === 'number' && typeof rawEvt.yPercent === 'number') {
        await prisma.clickHeatmapPoint.create({
          data: {
            sessionId: session.id,
            visitorId: visitor.id,
            pageUrl: rawEvt.pageUrl,
            deviceType: rawEvt.deviceType || uaInfo.deviceType,
            xPercent: Math.min(100, Math.max(0, rawEvt.xPercent)),
            yPercent: Math.min(100, Math.max(0, rawEvt.yPercent)),
            viewportWidth: rawEvt.screenWidth || 1200,
            viewportHeight: rawEvt.screenHeight || 800,
            elementTag: rawEvt.elementType || null,
            elementText: rawEvt.elementText ? rawEvt.elementText.substring(0, 80) : null,
            isDeadClick: rawEvt.eventName === 'dead_click',
          },
        });
      }

      // E. Conversions
      if (isConversion) {
        await prisma.conversionLog.create({
          data: {
            sessionId: session.id,
            visitorId: visitor.id,
            conversionKey: rawEvt.eventName,
            conversionLabel: label || rawEvt.eventName,
            pageUrl: rawEvt.pageUrl,
            revenueEstimate: Number(meta.revenueEstimate || 0) || null,
            metadataJson: Object.keys(meta).length > 0 ? JSON.stringify(meta) : null,
          },
        });
      }

      // F. Technical Error Monitoring
      if (
        category === 'error' ||
        rawEvt.eventName === 'javascript_error' ||
        rawEvt.eventName === 'api_error' ||
        rawEvt.eventName === 'page_not_found'
      ) {
        const msg = String(meta.message || rawEvt.elementText || 'Unknown runtime error').substring(0, 500);
        const errType =
          rawEvt.eventName === 'page_not_found'
            ? '404'
            : rawEvt.eventName === 'api_error'
            ? 'api'
            : 'javascript';
        const resolvedStatusCode =
          meta.statusCode ? Number(meta.statusCode) : rawEvt.eventName === 'page_not_found' ? 404 : null;

        const existingErr = await prisma.technicalErrorLog.findFirst({
          where: { message: msg, pageUrl: rawEvt.pageUrl, resolved: false },
        });

        if (existingErr) {
          await prisma.technicalErrorLog.update({
            where: { id: existingErr.id },
            data: {
              occurrenceCount: { increment: 1 },
              lastSeenAt: now,
            },
          });
        } else {
          await prisma.technicalErrorLog.create({
            data: {
              errorType: errType,
              severity: rawEvt.eventName === 'api_error' ? 'high' : rawEvt.eventName === 'page_not_found' ? 'low' : 'medium',
              message: msg,
              stackTraceSanitized: meta.stack ? String(meta.stack).substring(0, 1000) : null,
              pageUrl: rawEvt.pageUrl,
              sessionId: session.id,
              visitorId: visitor.id,
              statusCode: resolvedStatusCode,
            },
          });
        }
      }

      // G. Update RegisteredFeature activity counter if matched
      if (meta.featureKey) {
        await prisma.registeredFeature.updateMany({
          where: { featureKey: String(meta.featureKey) },
          data: {
            totalInteractions: { increment: 1 },
            lastUsedAt: now,
          },
        });
      }

      processed++;
    } catch (e: any) {
      console.error('Error processing tracking event:', e);
      errors.push(e.message || 'Database error processing event');
    }
  }

  return { processed, errors };
}
