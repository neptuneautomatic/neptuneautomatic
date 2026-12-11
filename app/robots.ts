import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.neptuneautomatic.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/thank-you/', '/videos', '/video-showcase'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
