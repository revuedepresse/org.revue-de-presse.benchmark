import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

// The three failures from the grid that the code can answer. The fourth, 8.3,
// needs a language the feed does not carry.

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = join(__dirname, '../../src');
const read = (p: string) => readFileSync(join(src, p), 'utf8');

describe('11.10 — a required field says so, visibly', () => {
  // The criterion takes a per-field marker or one general mention placed
  // before the fields; either must be visible AND exposed, not just `required`
  // on the input, which a sighted person never sees.
  it('the newsletter form carries a visible mention of what is required', () => {
    const source = read('components/NewsletterPage.lite.tsx');
    expect(source).toMatch(/newsletter\.required-note|required-note/);
  });

  it('that mention is a translated string, not hard-coded', () => {
    const fr = JSON.parse(read('locales/fr-FR.json'));
    const en = JSON.parse(read('locales/en-GB.json'));
    expect(fr['newsletter.required-note']).toBeTruthy();
    expect(en['newsletter.required-note']).toBeTruthy();
  });
});

describe('12.1 — a second navigation system', () => {
  it('a sitemap page exists', () => {
    expect(existsSync(join(src, 'components/SitemapPage.lite.tsx'))).toBe(true);
  });

  it('it is reachable from the footer of every page', () => {
    expect(read('components/BannerAbout.lite.tsx')).toMatch(/data-view="sitemap"/);
  });

  it('it names the sections of the site, not just itself', () => {
    const source = read('components/SitemapPage.lite.tsx');
    for (const href of ['/sources', '/lettre-quotidienne', '/nous-contacter', '/accessibilite']) {
      expect(source, `sitemap omits ${href}`).toContain(href);
    }
  });
});

describe('14.1 — the documentation includes a usage guide', () => {
  // Test 2 of the criterion asks for a guide to using the accessibility
  // features, which describing them does not satisfy.
  it('the statement page explains how to use what it offers', () => {
    expect(read('components/AccessibilityPage.lite.tsx')).toMatch(/id="acc-guide"/);
  });
});
