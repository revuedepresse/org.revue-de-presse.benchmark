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

const NOSCRIPT_BANNER_HTML = `<noscript>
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
  <div class="rdp-noscript-banner" role="alert" aria-live="polite">
    <div class="rdp-noscript-banner-inner">
      <h1>JavaScript requis</h1>
      <p>Revue de presse nécessite JavaScript pour son bon fonctionnement.</p>
    </div>
  </div>
</noscript>`;

// The banner for one request, or the empty string where the page must stay
// readable without it. Exported on its own so the choice can be tested
// without standing up a renderer.
export function noscriptBannerFor(path: string): string {
  // Compare the path alone: a query string belongs to the visit, not the
  // document, and a trailing slash names the same page. Matching on the raw
  // value would have let `…/mentions-legales?utm_source=tiktok` — which is
  // how a link shared for review tends to arrive — fall through to the
  // blanking banner.
  const route = (path.split('?')[0] ?? '').replace(/\/+$/, '') || '/';

  if ((LEGAL_DOCUMENT_PATHS as readonly string[]).includes(route)) {

    return '';

  }

  return NOSCRIPT_BANNER_HTML;
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    const banner = noscriptBannerFor(event.path);

    if (banner === '') {

      return;

    }

    html.bodyAppend.push(banner);
  });
});
