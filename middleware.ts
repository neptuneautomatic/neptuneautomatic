import { NextRequest, NextResponse } from 'next/server';

const STATIC_EXT_RE = /\.(png|jpg|jpeg|webp|gif|svg|ico|css|js|map|json|xml|txt|woff|woff2|ttf|pdf|mp4|webm)$/i;

const SEARCH_AND_AI_BOT_RE =
  /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|sogou|exabot|ia_archiver|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|google-extended|googleother|ccbot|bytespider|meta-externalagent|facebookexternalhit|facebookbot|amazonbot|applebot|cohere-ai|diffbot|youbot|deepseekbot|grok|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|scrapy|curl\/|wget\/|python-requests|python-urllib|httpx|aiohttp|go-http-client|libwww-perl/i;

const SENSITIVE_FILE_PROBE_RE =
  /^\/(\.env|\.git|prisma\/|package(-lock)?\.json|tsconfig\.json|next\.config|.*\.db$|.*\.sqlite)/i;

const PRIVATE_NOINDEX_HEADER =
  'noindex, nofollow, noarchive, nosnippet, noimageindex, nocache, noai, noimageai';

function applyPrivateSecurityHeaders(response: NextResponse) {
  response.headers.set('X-Robots-Tag', PRIVATE_NOINDEX_HEADER);
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get('user-agent') || '';

  // 1. Block direct probes to environment, database, config, or source metadata files
  if (SENSITIVE_FILE_PROBE_RE.test(pathname)) {
    return applyPrivateSecurityHeaders(
      NextResponse.json(
        { error: 'Forbidden: Private backend resource' },
        { status: 403 }
      )
    );
  }

  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');
  const isApiPath = pathname === '/api' || pathname.startsWith('/api/');

  // 2. Actively block all search engines, AI crawlers, and scraping tools on backend/API routes
  if (isAdminPath || isApiPath) {
    if (SEARCH_AND_AI_BOT_RE.test(userAgent)) {
      return applyPrivateSecurityHeaders(
        NextResponse.json(
          {
            error:
              'Forbidden: Backend administration and APIs are private and blocked from search engines, crawlers, and AI tools.',
          },
          { status: 403 }
        )
      );
    }

    // Redirect unauthenticated deep /admin/* routes to /admin/login/
    if (
      isAdminPath &&
      pathname !== '/admin' &&
      pathname !== '/admin/' &&
      pathname !== '/admin/login' &&
      pathname !== '/admin/login/'
    ) {
      const hasSessionCookie = Boolean(request.cookies.get('neptune_admin_token')?.value);
      if (!hasSessionCookie) {
        const loginUrl = new URL('/admin/login/', request.url);
        return applyPrivateSecurityHeaders(NextResponse.redirect(loginUrl));
      }
    }

    return applyPrivateSecurityHeaders(NextResponse.next());
  }

  if (
    pathname === '/404' ||
    pathname === '/404/' ||
    pathname === '/not-found' ||
    pathname === '/not-found/' ||
    pathname.startsWith('/_not-found')
  ) {
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet, noimageindex');
    return res;
  }

  if (
    pathname === '/' ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/assets') ||
    STATIC_EXT_RE.test(pathname)
  ) {
    return NextResponse.next();
  }

  try {
    const localPort = process.env.PORT || '8080';
    const resolveUrl = `http://127.0.0.1:${localPort}/api/seo/resolve?path=${encodeURIComponent(pathname)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 300);
    const res = await fetch(resolveUrl, {
      signal: controller.signal,
      headers: { 'x-internal-redirect-check': '1' },
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data?.redirect?.targetUrl) {
        const target = data.redirect.targetUrl;
        const status = data.redirect.statusCode === 302 ? 302 : 301;
        const destination = target.startsWith('http')
          ? target
          : new URL(target, request.url).toString();

        const destPath = target.startsWith('http') ? '' : new URL(destination).pathname;
        if (destPath !== pathname) {
          return NextResponse.redirect(destination, status);
        }
      }
    }
  } catch {
    // Fail open if lookup times out or fails
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
