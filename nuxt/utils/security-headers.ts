/**
 * The response headers the site serves on every route.
 *
 * Nitro applies these to the pages it renders; netlify.toml repeats them for
 * the files Netlify's CDN serves without invoking the function. Both are
 * needed, and security-headers.spec.ts holds them to the same values.
 */
/**
 * Before promoting style-src or script-src out of report-only: the TikTok
 * publisher's capture calls page.addStyleTag() to hide page chrome, and its
 * browser context sets no bypassCSP, so an enforced style-src blocks that
 * call outright and the daily video fails. Give the capture bypassCSP, or
 * serve it a nonce, in the same change.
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
