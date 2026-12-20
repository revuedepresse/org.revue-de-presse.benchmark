/**
 * The response headers the site serves on every route.
 *
 * Nitro applies these to the pages it renders; netlify.toml repeats them for
 * the files Netlify's CDN serves without invoking the function. Both are
 * needed, and security-headers.spec.ts holds them to the same values.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
  'Content-Security-Policy': "object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'Content-Security-Policy-Report-Only': [
    "default-src 'self'",
    "script-src 'self' 'report-sample'",
    "style-src 'self' 'report-sample'",
    "img-src 'self' data: https://cdn.bsky.app",
    "font-src 'self'",
    "connect-src 'self' https://api.revue-de-presse.org",
    "manifest-src 'self'",
    "form-action 'self' https://api.revue-de-presse.org",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
});
