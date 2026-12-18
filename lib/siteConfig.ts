import prisma from '@/lib/prisma';

export interface SiteMenuItemConfig {
  id: string;
  label: string;
  url: string;
  target: string;
  parentId?: string | null;
  itemType?: string;
  icon?: string | null;
  isMegaMenu?: boolean;
}

export interface PublicSiteConfig {
  siteTitle: string;
  siteTagline: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
  salesPhone: string;
  contactAddress: string;
  contactHours: string;
  footerCopyright: string;
  brandColorPrimary: string;
  brandColorAccent: string;
  brandColorCyan: string;
  headerAnnouncementEnabled: boolean;
  headerAnnouncementText: string;
  socialLinkedin: string;
  socialYoutube: string;
  socialFacebook: string;
  socialTwitter: string;
  ga4MeasurementId: string;
  gtmId: string;
  gscVerificationCode: string;
  googleAdsConversionId: string;
  primaryHeaderMenu: SiteMenuItemConfig[];
  footerQuickLinksMenu: SiteMenuItemConfig[];
  headerTemplateSections?: any[] | null;
  footerTemplateSections?: any[] | null;
  globalDesignTokens?: Record<string, string> | null;
}

export const DEFAULT_SITE_CONFIG: PublicSiteConfig = {
  siteTitle: 'Neptune Automatic Pvt. Ltd.',
  siteTagline: 'India’s Premier Access Automation & Smart Parking Solutions',
  logoUrl: '/assets/images/neptune-logo.png',
  contactEmail: 'connect@neptuneautomatic.com',
  contactPhone: '+91 8010 807 000',
  salesPhone: '+91 95555 00300',
  contactAddress:
    'Head Quarter : Sector 156, Noida, Uttar Pradesh 201304\nOffice : A-11, A Block, Sector 59, Noida, Uttar Pradesh 201309',
  contactHours: 'Mon - Sat: 9:00 AM - 6:30 PM IST',
  footerCopyright:
    '© 2026 Neptune Automatic Pvt. Ltd. All rights reserved. ISO 9001:2015 Certified.',
  brandColorPrimary: '#01358b',
  brandColorAccent: '#D32628',
  brandColorCyan: '#56ACDD',
  headerAnnouncementEnabled: false,
  headerAnnouncementText:
    'Pan-India Fast Track Deployment: K4/K12 Crash Bollards & FASTag RFID Plazas',
  socialLinkedin: 'https://www.linkedin.com/company/neptune-automatic-pvt-ltd/',
  socialYoutube: 'https://www.youtube.com/@NeptuneAutomatic',
  socialFacebook: 'https://www.facebook.com/neptuneautomatic/',
  socialTwitter: 'https://twitter.com/neptuneauto',
  ga4MeasurementId: '',
  gtmId: '',
  gscVerificationCode: '',
  googleAdsConversionId: '',
  primaryHeaderMenu: [],
  footerQuickLinksMenu: [],
};

const BLOCKED_PUBLIC_KEYS = new Set([
  'google_client_id',
  'google_client_secret',
  'google_refresh_token',
  'google_access_token',
  'google_redirect_uri',
  'google_analytics_oauth_client_id',
  'google_analytics_oauth_client_secret',
  'google_analytics_refresh_token',
  'google_analytics_access_token',
  'google_analytics_token_expires_at',
  'google_analytics_oauth_redirect_uri',
  'google_ads_developer_token',
  'seo_robots_txt_mode',
  'seo_robots_txt_content',
  'seo_sitemap_xml_mode',
  'seo_sitemap_xml_content',
  'mailer_type',
  'smtp_host',
  'smtp_port',
  'smtp_secure',
  'smtp_user',
  'smtp_pass',
]);

export async function getPublicSiteConfig(): Promise<PublicSiteConfig> {
  try {
    const [settingsRows, menus, activeHeaderFooterTemplates] = await Promise.all([
      prisma.websiteSetting.findMany({
        where: { isPublic: true },
      }),
      prisma.menu.findMany({
        where: {
          slug: { in: ['primary_header', 'footer_quick_links'] },
        },
        include: {
          items: {
            orderBy: { orderIndex: 'asc' },
          },
        },
      }),
      prisma.builderTemplate.findMany({
        where: {
          templateType: { in: ['header', 'footer'] },
          isDefault: true,
          status: 'published',
        },
      }),
    ]);

    const headerTpl = activeHeaderFooterTemplates.find((t) => t.templateType === 'header');
    const footerTpl = activeHeaderFooterTemplates.find((t) => t.templateType === 'footer');
    let headerTemplateSections: any[] | null = null;
    let footerTemplateSections: any[] | null = null;
    try {
      if (headerTpl?.contentJson) headerTemplateSections = JSON.parse(headerTpl.contentJson);
      if (footerTpl?.contentJson) footerTemplateSections = JSON.parse(footerTpl.contentJson);
    } catch {}

    let globalDesignTokens: Record<string, string> | null = null;
    const designRow = settingsRows.find((r) => r.key === 'global_design_tokens');
    if (designRow?.value) {
      try {
        globalDesignTokens = JSON.parse(designRow.value);
      } catch {}
    }

    const map = new Map<string, string>();
    for (const row of settingsRows) {
      if (!BLOCKED_PUBLIC_KEYS.has(row.key)) {
        map.set(row.key, row.value);
      }
    }

    const pick = (keys: string[], fallback: string) => {
      for (const k of keys) {
        const val = map.get(k);
        if (val !== undefined && val !== '') return val;
      }
      return fallback;
    };

    const primaryMenu = menus.find((m) => m.slug === 'primary_header');
    const footerMenu = menus.find((m) => m.slug === 'footer_quick_links');

    return {
      siteTitle: pick(['site_title', 'site_name'], DEFAULT_SITE_CONFIG.siteTitle),
      siteTagline: pick(['site_tagline'], DEFAULT_SITE_CONFIG.siteTagline),
      logoUrl: pick(['logo_url', 'header_logo'], DEFAULT_SITE_CONFIG.logoUrl),
      contactEmail: pick(['contact_email'], DEFAULT_SITE_CONFIG.contactEmail),
      contactPhone: pick(['contact_phone'], DEFAULT_SITE_CONFIG.contactPhone),
      salesPhone: pick(['sales_phone'], DEFAULT_SITE_CONFIG.salesPhone),
      contactAddress: pick(['contact_address', 'office_address'], DEFAULT_SITE_CONFIG.contactAddress),
      contactHours: pick(['contact_hours', 'working_hours'], DEFAULT_SITE_CONFIG.contactHours),
      footerCopyright: pick(['footer_copyright', 'copyright_text'], DEFAULT_SITE_CONFIG.footerCopyright),
      brandColorPrimary: pick(['brand_color_primary'], DEFAULT_SITE_CONFIG.brandColorPrimary),
      brandColorAccent: pick(['brand_color_accent'], DEFAULT_SITE_CONFIG.brandColorAccent),
      brandColorCyan: pick(['brand_color_cyan'], DEFAULT_SITE_CONFIG.brandColorCyan),
      headerAnnouncementEnabled: map.get('header_announcement_enabled') === 'true',
      headerAnnouncementText: pick(['header_announcement_text'], DEFAULT_SITE_CONFIG.headerAnnouncementText),
      socialLinkedin: pick(['social_linkedin'], DEFAULT_SITE_CONFIG.socialLinkedin),
      socialYoutube: pick(['social_youtube'], DEFAULT_SITE_CONFIG.socialYoutube),
      socialFacebook: pick(['social_facebook'], DEFAULT_SITE_CONFIG.socialFacebook),
      socialTwitter: pick(['social_twitter'], DEFAULT_SITE_CONFIG.socialTwitter),
      ga4MeasurementId: pick(['ga4_measurement_id'], ''),
      gtmId: pick(['gtm_id'], ''),
      gscVerificationCode: pick(['gsc_verification_code'], ''),
      googleAdsConversionId: pick(['google_ads_conversion_id'], ''),
      primaryHeaderMenu: (primaryMenu?.items || []).map((it: any) => ({
        id: it.id,
        label: it.label,
        url: it.url,
        target: it.target || '_self',
        parentId: it.parentId || null,
        itemType: it.itemType || 'custom',
        icon: it.icon || null,
        isMegaMenu: Boolean(it.isMegaMenu),
      })),
      footerQuickLinksMenu: (footerMenu?.items || []).map((it: any) => ({
        id: it.id,
        label: it.label,
        url: it.url,
        target: it.target || '_self',
        parentId: it.parentId || null,
        itemType: it.itemType || 'custom',
        icon: it.icon || null,
        isMegaMenu: Boolean(it.isMegaMenu),
      })),
      headerTemplateSections,
      footerTemplateSections,
      globalDesignTokens,
    };
  } catch (err) {
    console.error('Error loading public site config:', err);
    return DEFAULT_SITE_CONFIG;
  }
}
