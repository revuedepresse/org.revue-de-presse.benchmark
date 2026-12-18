import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_PATHS, noscriptBannerFor, noscriptStyleFor } from './noscript-banner';

describe('noscriptBannerFor', () => {
  it('shows the banner on an ordinary page', () => {
    const banner = noscriptBannerFor('/2026-12-13/actualites-du-samedi-13-decembre-2026');

    expect(banner).toContain('JavaScript requis');
  });

  // <style> is not permitted under <body>, which an HTML validator reports and
  // criterion 8.2 counts against the page. The spec does allow <noscript> in
  // <head> holding <style>, so the rules go there and only the banner itself
  // stays in the body. Both halves answer to the same path, or a page would
  // get the blanking rule without the banner that explains it.
  it('puts the blanking rule in the head, not beside the banner', () => {
    const path = '/2026-12-13/actualites-du-samedi-13-decembre-2026';

    expect(noscriptStyleFor(path)).toContain('body > *:not(noscript)');
    expect(noscriptStyleFor(path)).toContain('<style>');
    expect(noscriptBannerFor(path)).not.toContain('<style>');
  });

  it.each(LEGAL_DOCUMENT_PATHS)('leaves %s free of the blanking rule too', (path) => {
    expect(noscriptStyleFor(path)).toBe('');
  });

  // A reviewer — at TikTok, at a store, at a registrar — fetches these with
  // JavaScript off, and the blanking rule would leave them nothing but the
  // banner. The documents are server-rendered in full, so there is nothing
  // for the banner to stand in for.
  it.each(LEGAL_DOCUMENT_PATHS)('leaves %s readable without JavaScript', (path) => {
    expect(noscriptBannerFor(path)).toBe('');
  });

  it('reads the path alone, past a trailing slash or a query string', () => {
    expect(noscriptBannerFor('/mentions-legales/')).toBe('');
    expect(noscriptBannerFor('/mentions-legales?utm_source=tiktok')).toBe('');
    expect(noscriptBannerFor('/politique-de-confidentialite/')).toBe('');
  });

  it('does not mistake a page that merely begins the same way', () => {
    expect(noscriptBannerFor('/mentions-legales-archivees')).toContain('JavaScript requis');
  });
});
