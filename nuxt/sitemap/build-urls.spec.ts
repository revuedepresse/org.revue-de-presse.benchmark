import { describe, it, expect } from 'vitest';
import {
  formatYmd,
  localizeDate,
  days,
  buildLegacySitemapUrls,
  HIGHLIGHTS_PATH_PREFIX,
  LIST_QUERIES,
  SITEMAP_MIN_DATE,
  DAY_VARIANTS,
} from './build-urls';

import { datedPathIsWellFormed } from '../utils/addresses';

// A Markdown variant's loc: `.md` sits on the path, before any query.
const isMarkdown = (loc: string): boolean => /\.md(\?|$)/.test(loc);

describe('formatYmd', () => {
  it('zero-pads month and day', () => {
    expect(formatYmd(new Date(2025, 0, 5))).toBe('2025-01-05');
  });

  it('renders December correctly', () => {
    expect(formatYmd(new Date(2026, 11, 31))).toBe('2026-12-31');
  });
});

describe('localizeDate', () => {
  it('produces a kebab-case French long date', () => {
    // "1 mai 2026" → "jeudi-1-mai-2026" (or similar; depends on system tz).
    const out = localizeDate('2026-05-01');
    expect(out).toMatch(/^[a-z]+-\d{1,2}-[a-z]+-\d{4}$/);
  });

  it('strips diacritics (e.g. "février" → "fevrier")', () => {
    const out = localizeDate('2026-02-15');
    expect(out).not.toMatch(/[éèàâîôûç]/);
    expect(out).toContain('fevrier');
  });
});

describe('HIGHLIGHTS_PATH_PREFIX', () => {
  it('matches the legacy literal', () => {
    expect(HIGHLIGHTS_PATH_PREFIX).toBe('/actualites-du-');
  });
});

describe('SITEMAP_MIN_DATE', () => {
  it('matches the legacy literal', () => {
    expect(SITEMAP_MIN_DATE).toBe('04 Mar 2025 00:00:00 GMT');
  });
});

describe('days', () => {
  it('returns at least one entry when until equals min date', () => {
    const until = new Date(Date.parse(SITEMAP_MIN_DATE));
    const result = days(until);
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result[0]).toBe('/2025-03-04');
  });

  it('produces leading-slash YYYY-MM-DD strings', () => {
    const until = new Date(Date.parse('10 Mar 2025 00:00:00 GMT'));
    const result = days(until);
    expect(result.every((d) => /^\/\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true);
  });

  it('covers the whole inclusive range from min to until', () => {
    const until = new Date(Date.parse('06 Mar 2025 00:00:00 GMT'));
    const result = days(until);
    expect(result).toContain('/2025-03-04');
    expect(result).toContain('/2025-03-05');
    expect(result).toContain('/2025-03-06');
  });
});

describe('buildLegacySitemapUrls', () => {
  it('emits the homepage first with daily changefreq', async () => {
    const urls = await buildLegacySitemapUrls();
    expect(urls[0]?.loc).toBe('/');
    expect(urls[0]?.changefreq).toBe('daily');
    expect(urls[0]?.lastmod).toBeDefined();
  });

  it('includes the fixed pages with their legacy lastmods', async () => {
    const urls = await buildLegacySitemapUrls();
    const byLoc = new Map(urls.map((u) => [u.loc, u]));
    expect(byLoc.get('/mentions-legales')?.lastmod).toBe(
      new Date('2026-05-27').toISOString(),
    );
    expect(byLoc.get('/conditions-utilisation')?.lastmod).toBe(
      new Date('2026-05-27').toISOString(),
    );
    expect(byLoc.get('/nous-contacter')?.lastmod).toBe(
      new Date('2023-03-02').toISOString(),
    );
    expect(byLoc.get('/nous-soutenir')?.lastmod).toBe(
      new Date('2023-03-07').toISOString(),
    );
    expect(byLoc.get('/sources')?.lastmod).toBe(
      new Date('2025-03-08').toISOString(),
    );
  });

  it('leaves out the newsletter pages, only shown in preview', async () => {
    const urls = await buildLegacySitemapUrls();
    expect(urls.filter((u) => u.loc.startsWith('/lettre-quotidienne'))).toEqual([]);
  });

  it('emits a yesterday-highlight entry with daily changefreq', async () => {
    const urls = await buildLegacySitemapUrls();
    const dailies = urls.filter((u) => u.changefreq === 'daily');
    // Homepage + yesterday-highlight, for each publisher list.
    expect(dailies.length).toBe(2 * LIST_QUERIES.length);
  });

  it('uses `loc` (not `url`) per @nuxtjs/sitemap v8 schema', async () => {
    const urls = await buildLegacySitemapUrls();
    expect(urls.every((u) => typeof u.loc === 'string')).toBe(true);
    expect(urls.every((u) => !('url' in u))).toBe(true);
  });

  it('does not include yesterday twice (filtered from days())', async () => {
    const urls = await buildLegacySitemapUrls();
    const yesterdayIso = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    })();
    // HTML only: the Markdown variants have their own per-day count, asserted
    // separately below, and they deliberately carry the ranking dimension the
    // pages do not.
    const matchingYesterday = urls.filter(
      (u) => u.loc.startsWith(`/${yesterdayIso}/actualites-du-`) && !isMarkdown(u.loc),
    );
    // Once per list, and no more: days() still filters yesterday out of the archive.
    expect(matchingYesterday.length).toBe(LIST_QUERIES.length);
    expect(new Set(matchingYesterday.map((u) => u.loc)).size).toBe(LIST_QUERIES.length);
  });

  it('offers the home page, yesterday and the sources through each list', async () => {
    const urls = await buildLegacySitemapUrls();
    const locs = urls.map((u) => u.loc);

    expect(LIST_QUERIES).toEqual(['', '?liste=coop-medias', '?liste=fr-coop-medias']);
    for (const query of LIST_QUERIES) {
      expect(locs).toContain(`/${query}`);
      expect(locs).toContain(`/sources${query}`);
      expect(locs.some((loc) => loc.includes('/actualites-du-') && loc.endsWith(query))).toBe(true);
    }
  });

  it('archives every day once per list', async () => {
    const urls = await buildLegacySitemapUrls();
    const dated = urls.filter((u) => u.loc.includes('/actualites-du-') && !isMarkdown(u.loc));
    const firstDay = dated.filter((u) => u.loc.startsWith('/2025-03-04/'));

    expect(firstDay.map((u) => u.loc.replace(/^[^?]+/, ''))).toEqual(LIST_QUERIES);
    expect(dated.length % LIST_QUERIES.length).toBe(0);
    // A day carries the same lastmod whichever list reads it.
    expect(new Set(firstDay.map((u) => u.lastmod)).size).toBe(1);
  });

  it('carries a Markdown variant of every day, for every list and both rankings', async () => {
    const urls = await buildLegacySitemapUrls();
    const md = urls.filter((u) => isMarkdown(u.loc));
    const html = urls.filter((u) => u.loc.includes('/actualites-du-') && !isMarkdown(u.loc));

    // Three lists times two rankings, against three HTML pages: the ranking
    // dimension belongs to the Markdown surface only.
    expect(md.length).toBe((html.length / LIST_QUERIES.length) * DAY_VARIANTS.length);

    const firstDay = md
      .filter((u) => u.loc.startsWith('/2025-03-04/'))
      .map((u) => u.loc.replace(/^[^?]+/, ''));
    expect(new Set(firstDay).size).toBe(DAY_VARIANTS.length);
    expect(firstDay).toContain('');
    expect(firstDay).toContain('?classement=premiere-mesure');
    expect(firstDay).toContain('?liste=coop-medias');
    expect(firstDay).toContain('?liste=fr-coop-medias&classement=premiere-mesure');
  });

  it('puts .md before the query string, never after it', async () => {
    const urls = await buildLegacySitemapUrls();
    for (const url of urls.filter((u) => isMarkdown(u.loc))) {
      expect(url.loc).toMatch(/\.md(\?|$)/);
    }
  });

  it('gives a day the same lastmod in both representations', async () => {
    const urls = await buildLegacySitemapUrls();
    const day = '/2025-03-04/';
    const lastmods = new Set(
      urls.filter((u) => u.loc.startsWith(day)).map((u) => u.lastmod),
    );
    expect(lastmods.size).toBe(1);
  });

  it('advertises no Markdown address the route would reject', async () => {
    const urls = await buildLegacySitemapUrls();
    const md = urls.filter((u) => isMarkdown(u.loc));
    // The route accepts a path whose French suffix names the day the path
    // names, and nothing else. Every loc the builder emits has to clear that
    // same check, or the sitemap publishes a 404.
    for (const url of md) {
      const [pathname = url.loc] = url.loc.split('?');
      expect(datedPathIsWellFormed(pathname), `${url.loc} would 404`).toBe(true);
    }
  });

  it('never lists the same address twice', async () => {
    const urls = await buildLegacySitemapUrls();
    expect(new Set(urls.map((u) => u.loc)).size).toBe(urls.length);
  });

  it("does not include today (today's content is not yet published)", async () => {
    const urls = await buildLegacySitemapUrls();
    const todayIso = (() => {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    })();
    const matchingToday = urls.filter((u) => u.loc.startsWith(`/${todayIso}/`));
    expect(matchingToday.length).toBe(0);
  });
});
