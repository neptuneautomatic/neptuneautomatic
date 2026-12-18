/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  images: {
    unoptimized: true,
  },
  async headers() {
    const privateBackendHeaders = [
      {
        key: 'X-Robots-Tag',
        value: 'noindex, nofollow, noarchive, nosnippet, noimageindex, nocache, noai, noimageai',
      },
      {
        key: 'Cache-Control',
        value: 'no-store, no-cache, must-revalidate, private, max-age=0',
      },
      {
        key: 'Pragma',
        value: 'no-cache',
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'Referrer-Policy',
        value: 'no-referrer',
      },
    ];

    return [
      {
        source: '/admin/:path*',
        headers: privateBackendHeaders,
      },
      {
        source: '/api/:path*',
        headers: privateBackendHeaders,
      },
    ];
  },
};

export default nextConfig;
