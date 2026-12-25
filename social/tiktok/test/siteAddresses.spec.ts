import { describe, expect, it } from 'vitest';
import { htmlUrlFor } from '../src/siteAddresses.ts';
import { captureUrlFor } from '../src/render/captureUrl.ts';

const DAYS = [
  '2026-12-17', // an ordinary Thursday
  '2026-08-01', // the first of the month: the site writes "1", prose "1er"
  '2026-02-29', // a leap day
  '2026-05-01', // a month whose name carries no accent
  '2026-12-01',
];

const LISTS = ['fr', 'coop-medias'] as const;

const RETIRED = /[?&](liste|classement)=/;

describe('the addresses this app publishes', () => {
  it('never carries a retired query parameter', () => {
    for (const day of DAYS) {
      for (const list of LISTS) {
        expect(htmlUrlFor({ day, list })).not.toMatch(RETIRED);
        expect(captureUrlFor('https://revue-de-presse.org', day, list)).not.toMatch(RETIRED);
      }
    }
  });

  it('names a non-default list by path segment, not by query', () => {
    for (const day of DAYS) {
      expect(htmlUrlFor({ day, list: 'coop-medias' })).toMatch(/\/medias-societaires-coop-medias$/);
    }
  });

  it('gives the French media reading no variant segment at all', () => {
    for (const day of DAYS) {
      expect(htmlUrlFor({ day, list: 'fr' })).toMatch(/\/actualites-du-[a-z0-9-]+$/);
    }
  });
});
