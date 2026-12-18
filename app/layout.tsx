import type { Metadata } from 'next';
import { IBM_Plex_Sans } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { ModalProvider } from '@/context/ModalContext';
import { SiteConfigProvider } from '@/context/SiteConfigContext';
import { getPublicSiteConfig } from '@/lib/siteConfig';
import SiteShell from '@/components/layout/SiteShell';
import UniversalBreadcrumbs from '@/components/seo/UniversalBreadcrumbs';
import WebsiteTracker from '@/components/tracking/WebsiteTracker';
import { Suspense } from 'react';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.neptuneautomatic.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Neptune Automatic — India's Premier Access Automation & Smart Parking Solutions",
  description:
    "Neptune Automatic Pvt. Ltd. (NAPL) is India's leading turnkey manufacturer of automatic boom barriers, crash-rated bollards, intelligent parking management systems (PMS), and perimeter security automation since 2005.",
  keywords: [
    'Boom Barriers',
    'Automatic Bollards',
    'Parking Management System',
    'Parking Management Solutions',
    'PMS India',
    'Crash Rated Bollards',
    'FASTag Parking',
    'Neptune Automatic',
    'Hostile Vehicle Mitigation',
    'Pedestrian Speed Gates',
  ],
  alternates: {
    canonical: './',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'Neptune Automatic Pvt. Ltd.',
    title: "Neptune Automatic — India's Premier Access Automation & Smart Parking Solutions",
    description:
      "Turnkey manufacturer of automatic boom barriers, crash-rated bollards, FASTag smart parking management solutions, and pedestrian turnstiles.",
    images: [
      {
        url: '/assets/images/neptune-logo.png',
        width: 1200,
        height: 630,
        alt: 'Neptune Automatic Pvt. Ltd.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Neptune Automatic — Access Automation & Smart Parking Solutions",
    description:
      "Turnkey manufacturer of automatic boom barriers, crash-rated bollards, and FASTag smart parking systems in India.",
    images: ['/assets/images/neptune-logo.png'],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/favicon.png',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteConfig = await getPublicSiteConfig();
  const brandVars = {
    '--color-logo-blue': siteConfig.globalDesignTokens?.primaryColor || siteConfig.brandColorPrimary,
    '--color-logo-red': siteConfig.globalDesignTokens?.accentColor || siteConfig.brandColorAccent,
    '--color-logo-cyan': siteConfig.globalDesignTokens?.secondaryColor || siteConfig.brandColorCyan,
    '--vb-primary': siteConfig.globalDesignTokens?.primaryColor || siteConfig.brandColorPrimary,
    '--vb-secondary': siteConfig.globalDesignTokens?.secondaryColor || siteConfig.brandColorCyan,
    '--vb-accent': siteConfig.globalDesignTokens?.accentColor || siteConfig.brandColorAccent,
  } as React.CSSProperties;

  const liveGtmIds = Array.from(
    new Set(
      [
        'GTM-M4JMK2MW',
        'GTM-W2LXSHJS',
        'GTM-KX7BLR4',
        'GTM-KJS9JQL',
        'GTM-WHWBRDT',
        siteConfig.gtmId,
      ].filter((id): id is string => Boolean(id && /^GTM-[A-Z0-9]+$/i.test(id)))
    )
  );

  const liveGtagIds = Array.from(
    new Set(
      [
        'UA-129728781-2',
        'GT-MJPC52Q7',
        'G-C2556501JP',
        'G-Y5BL2G9MND',
        siteConfig.ga4MeasurementId,
        siteConfig.googleAdsConversionId,
      ].filter((id): id is string => Boolean(id && /^(UA-[0-9]+-[0-9]+|(G|AW|GT)-[A-Z0-9-]+)$/i.test(id)))
    )
  );

  return (
    <html lang="en" data-theme="light" className={ibmPlexSans.variable} style={brandVars}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content={siteConfig.brandColorAccent || '#D32628'} />
        <meta
          name="google-site-verification"
          content={siteConfig.gscVerificationCode || '0cpHhcVg3eBEvmbVXUl_LjKmVRdtDV0edyAwq7S0rbI'}
        />
        <meta name="msvalidate.01" content="7259C568365942CC91EF06CEF833728A" />
        <meta name="yandex-verification" content="5c097df45b64d0ee" />
      </head>
      <body>
        {/* Google Tag Manager (noscript) — Exact containers from neptuneautomatic.com */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-W2LXSHJS"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-M4JMK2MW"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KX7BLR4"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <div id="fb-root" />

        {/* Google Tag Manager (head containers from neptuneautomatic.com) */}
        {liveGtmIds.map((gtmContainerId) => (
          <Script key={gtmContainerId} id={`napl-gtm-${gtmContainerId}`} strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmContainerId}');`}
          </Script>
        ))}

        {/* Google Analytics / Google Tag (gtag.js — UA-129728781-2, GT-MJPC52Q7, G-C2556501JP, G-Y5BL2G9MND) */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(liveGtagIds[0] || 'GT-MJPC52Q7')}`}
          strategy="afterInteractive"
        />
        <Script id="napl-gtag-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag("set","linker",{"domains":["www.neptuneautomatic.com"]});
gtag("js",new Date());
gtag("set","developer_id.dZTNiMT",true);
${liveGtagIds
  .map((id) =>
    id === 'GT-MJPC52Q7'
      ? `gtag("config","GT-MJPC52Q7",{"googlesitekit_post_type":"page"});`
      : `gtag("config","${id}");`
  )
  .join('\n')}
window._googlesitekit=window._googlesitekit||{};window._googlesitekit.throttledEvents=[];window._googlesitekit.gtagEvent=function(name,data){var key=JSON.stringify({name:name,data:data});if(window._googlesitekit.throttledEvents[key]){return}window._googlesitekit.throttledEvents[key]=true;setTimeout(function(){delete window._googlesitekit.throttledEvents[key]},5);gtag("event",name,Object.assign({},data,{event_source:"site-kit"},data&&data.user_data?{"developer_id.dZjRkOT":true}:{}))};`}
        </Script>

        {/* Hotjar Tracking Code (Site 3196378 from neptuneautomatic.com) */}
        <Script id="napl-hotjar-init" strategy="afterInteractive">
          {`(function(h,o,t,j,a,r){h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};h._hjSettings={hjid:3196378,hjsv:6};a=o.getElementsByTagName('head')[0];r=o.createElement('script');r.async=1;r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;a.appendChild(r)})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`}
        </Script>

        {/* Facebook SDK from neptuneautomatic.com */}
        <Script id="napl-facebook-sdk" strategy="lazyOnload">
          {`(function(d,s,id){var js,fjs=d.getElementsByTagName(s)[0];if(d.getElementById(id)){return}js=d.createElement(s);js.id=id;js.src="https://connect.facebook.net/en_US/sdk.js";if(fjs&&fjs.parentNode){fjs.parentNode.insertBefore(js,fjs)}})(document,'script','facebook-jssdk');`}
        </Script>

        <Suspense fallback={null}>
          <WebsiteTracker />
        </Suspense>
        <UniversalBreadcrumbs />
        <SiteConfigProvider config={siteConfig}>
          <ModalProvider>
            <SiteShell>{children}</SiteShell>
          </ModalProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
}
