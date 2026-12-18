// Injects the JS-disabled fallback banner as a direct child of <body>.
//
// Going through `app.head.noscript` lands the content in <head>, where the
// inner <div> banner is invalid HTML and gets dropped by the parser. The
// `render:html` hook is the canonical place to append raw body markup —
// Nuxt's config-level `nitro.hooks` doesn't reliably register for this hook,
// so we register from a Nitro server plugin.

import { defineNitroPlugin } from 'nitropack/runtime/plugin';

// The documents people are sent to read rather than to use: the legal notice
// and privacy policy, and the terms of service.
//
// They are excluded from the banner because the banner does not merely warn,
// it blanks: `body > *:not(noscript)` hides the page so that only the notice
// shows. Everywhere else that is right — the site is an application and a
// reader without JavaScript cannot work it. Here it is wrong twice over.
// These documents are served complete in the HTML and need no script to be
// read, and they are exactly the pages a reviewer visits with JavaScript off
// — at TikTok, at an app store, at a registrar — where a page that answers
// "JavaScript requis" and nothing else reads as a broken link. TikTok
// rejected the privacy policy link on 2026-12-13 for that reason.
export const LEGAL_DOCUMENT_PATHS = [
  '/mentions-legales',
  '/politique-de-confidentialite',
  '/conditions-utilisation',
] as const;

// The rules live in a <noscript> in the <head>, where the spec allows <style>
// and <body> does not: an HTML validator reports `<style> element is not
// permitted as content under <body>`, and criterion 8.2 counts that against
// the page. Splitting costs nothing — <noscript> in the head is honoured the
// same way — and the <div> still cannot go there, which is what the hook
// comment above is about.
const NOSCRIPT_STYLE_HTML = `<noscript>
  <style>
    body > *:not(noscript) { display: none !important; }
    .rdp-noscript-banner {
      position: fixed; inset: 0; z-index: 2147483647;
      display: flex; align-items: center; justify-content: center;
      margin: 0; padding: 24px;
      background: #006663; color: #fff;
      font: 16px/1.5 'Roboto', system-ui, -apple-system, sans-serif;
      text-align: center;
    }
    .rdp-noscript-banner-inner { max-width: 560px; }
    .rdp-noscript-banner h1 {
      margin: 0 0 12px;
      font: 600 1.5rem/1.3 'Signika', system-ui, sans-serif;
    }
    .rdp-noscript-banner p { margin: 0; opacity: 0.92; }
  </style>
</noscript>`;

// role="alert" already implies an assertive live region, so aria-live on top
// of it is both redundant and contradictory; the role alone is correct.
const NOSCRIPT_BANNER_HTML = `<noscript>
  <div class="rdp-noscript-banner" role="alert">
    <div class="rdp-noscript-banner-inner">
      <h1>JavaScript requis</h1>
      <p>Revue de presse nécessite JavaScript pour son bon fonctionnement.</p>
    </div>
  </div>
</noscript>`;

// Whether this request gets the fallback at all. Both halves ask the same
// question: a page that took the blanking rule without the banner would go
// blank with nothing to explain why.
function wantsNoscriptFallback(path: string): boolean {
  // Compare the path alone: a query string belongs to the visit, not the
  // document, and a trailing slash names the same page. Matching on the raw
  // value would have let `…/mentions-legales?utm_source=tiktok` — which is
  // how a link shared for review tends to arrive — fall through to the
  // blanking banner.
  const route = (path.split('?')[0] ?? '').replace(/\/+$/, '') || '/';

  return !(LEGAL_DOCUMENT_PATHS as readonly string[]).includes(route);
}

// The two halves of the fallback for one request, or the empty string where
// the page must stay readable without it. Exported on their own so the choice
// can be tested without standing up a renderer.
export function noscriptStyleFor(path: string): string {
  return wantsNoscriptFallback(path) ? NOSCRIPT_STYLE_HTML : '';
}

export function noscriptBannerFor(path: string): string {
  return wantsNoscriptFallback(path) ? NOSCRIPT_BANNER_HTML : '';
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const banner = noscriptBannerFor(event.path);

    if (banner === '') {

      return;

    }

    html.head.push(noscriptStyleFor(event.path));
    html.bodyAppend.push(banner);
  });
});
