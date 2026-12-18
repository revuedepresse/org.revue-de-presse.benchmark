import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { htmlUrlFor } from '../src/siteAddresses.ts';

// src/siteAddresses.ts is a copy of the site's nuxt/utils/addresses.ts, kept
// so this publisher can be released on its own. A copy drifts unless
// something checks, and this is that check — in the monorepo it compares the
// two; released on its own, there is nothing to compare and it says so.
const SITE_MODULE = fileURLToPath(new URL('../../../nuxt/utils/addresses.ts', import.meta.url));
const inMonorepo = existsSync(SITE_MODULE);

const DAYS = [
  '2026-12-17', // an ordinary Thursday
  '2026-08-01', // the first of the month: the site writes "1", prose "1er"
  '2026-02-29', // a leap day
  '2026-05-01', // a month whose name carries no accent
  '2026-12-01',
];

describe.skipIf(!inMonorepo)('the ported addresses still match the site', () => {
  it('agrees with nuxt/utils/addresses.ts on every list and day', async () => {
    const site = (await import('../../../nuxt/utils/addresses.ts')) as {
      htmlUrlFor: (v: { day: string; list: string }) => string;
    };

    for (const day of DAYS) {
      for (const list of ['fr', 'coop-medias'] as const) {
        expect(htmlUrlFor({ day, list })).toBe(site.htmlUrlFor({ day, list }));
      }
    }
  });
});

describe.runIf(!inMonorepo)('released on its own', () => {
  it('cannot compare against the site, and says so rather than passing quietly', () => {
    expect(inMonorepo).toBe(false);
  });
});
