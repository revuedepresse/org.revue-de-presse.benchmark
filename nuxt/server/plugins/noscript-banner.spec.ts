import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_PATHS, noscriptBannerFor } from './noscript-banner';

describe('noscriptBannerFor', () => {
  it('blanks the page behind the banner on an ordinary page', () => {
    const banner = noscriptBannerFor('/2026-12-13/actualites-du-samedi-13-decembre-2026');

    expect(banner).toContain('JavaScript requis');
    expect(banner).toContain('body > *:not(noscript)');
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
