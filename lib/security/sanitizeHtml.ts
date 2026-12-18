/**
 * Sanitizes HTML strings rendered from CMS blocks or widgets to prevent accidental
 * or unauthorized script injection while preserving rich formatting elements.
 */
export function sanitizeCmsHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  return rawHtml
    // Strip <script> blocks
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Strip <iframe> unless explicitly whitelisted YouTube/Vimeo/Google Maps embeds
    .replace(/<iframe\b([^>]*)>([\s\S]*?)<\/iframe>/gi, (match, attrs: string) => {
      const srcMatch = attrs.match(/src=["']([^"']+)["']/i);
      const src = srcMatch ? srcMatch[1] : '';
      if (/^https:\/\/(www\.youtube\.com|player\.vimeo\.com|www\.google\.com\/maps)/i.test(src)) {
        return match;
      }
      return '';
    })
    // Strip inline event handlers (onclick=, onerror=, onload=, etc.)
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Neutralize javascript: and data:text/html URIs in href/src
    .replace(/(href|src)\s*=\s*["']\s*(?:javascript:|data:text\/html)[^"']*["']/gi, '$1="#"');
}
