import { describe, expect, it } from 'vitest';
import { descriptionFor, staticPageMeta, titleFor, titleWithTopic } from './page-meta-text';
import type { DayVariant } from './addresses';

const day = (over: Partial<DayVariant> = {}): DayVariant => ({
  day: '2025-03-04',
  list: 'fr',
  ranking: 'fin-de-journee',
  ...over,
});

describe('titleFor', () => {
  it('names the day, so no two dated pages share a title', () => {
    expect(titleFor(day())).toBe('Revue de presse du mardi 4 mars 2025');
    expect(titleFor(day({ day: '2026-12-11' }))).toBe(
      'Revue de presse du vendredi 11 décembre 2026',
    );
  });

  it('names the publisher list, except the one the site shows by default', () => {
    expect(titleFor(day({ list: 'coop-medias' }))).toBe(
      'Revue de presse du mardi 4 mars 2025 — Coop-médias',
    );
    expect(titleFor(day({ list: 'fr-coop-medias' }))).toBe(
      'Revue de presse du mardi 4 mars 2025 — Médias français + Coop-médias',
    );
    expect(titleFor(day())).not.toContain('—');
  });

  it('names the ranking only when the address does', () => {
    expect(titleFor(day({ ranking: 'premiere-mesure' }))).toBe(
      'Revue de presse du mardi 4 mars 2025 — première mesure',
    );
    expect(titleFor(day())).not.toContain('journée');
  });

  it('names both when both differ from the default', () => {
    expect(titleFor(day({ list: 'coop-medias', ranking: 'premiere-mesure' }))).toBe(
      'Revue de presse du mardi 4 mars 2025 — Coop-médias, première mesure',
    );
  });

  it('gives the home page a title of its own, never a dated one', () => {
    const home = titleFor(day(), { home: true });
    expect(home).toBe('Revue de presse — top 10 quotidien des médias sur Bluesky');
    expect(home).not.toContain('2025');
  });
});

describe('descriptionFor', () => {
  it('describes the day it shows, so no two dated pages share a description', () => {
    expect(descriptionFor(day())).toBe(
      'Les publications de Médias français parmi les plus relayées sur Bluesky ' +
        'le mardi 4 mars 2025, classées par fin de journée.',
    );
  });

  it('never claims a count it cannot guarantee', () => {
    expect(descriptionFor(day())).not.toMatch(/\b10\b/);
  });

  it('says "parmi les plus relayées", like the rest of the site', () => {
    expect(descriptionFor(day())).toContain('parmi les plus relayées');
    expect(descriptionFor(day())).not.toContain('les 10 publications les plus');
  });

  it('carries the list and the ranking', () => {
    const d = descriptionFor(day({ list: 'coop-medias', ranking: 'premiere-mesure' }));
    expect(d).toContain('Coop-médias');
    expect(d).toContain('première mesure');
  });

  it('describes the home page as a daily habit, not as one day', () => {
    expect(descriptionFor(day(), { home: true })).toBe(
      'Chaque jour, les publications de Médias français parmi les plus relayées ' +
        'sur Bluesky la veille, classées par fin de journée.',
    );
  });

  it('stays within what a search result will show', () => {
    for (const list of ['fr', 'coop-medias', 'fr-coop-medias'] as const) {
      expect(descriptionFor(day({ list })).length).toBeLessThanOrEqual(160);
    }
  });
});

describe('staticPageMeta', () => {
  it('gives every non-dated view a title and a description of its own', () => {
    const views = [
      'legal', 'terms', 'contact', 'support',
      'sources', 'newsletter', 'newsletter-coop-medias',
    ] as const;
    const titles = views.map((v) => staticPageMeta(v)?.title);
    expect(titles.every((t) => typeof t === 'string' && t.length > 0)).toBe(true);
    expect(new Set(titles).size).toBe(views.length);
    for (const v of views) {
      const meta = staticPageMeta(v)!;
      expect(meta.description.length).toBeGreaterThan(40);
      expect(meta.description.length).toBeLessThanOrEqual(160);
    }
  });

  it('leaves the dated view alone, which has a day to name', () => {
    expect(staticPageMeta('main')).toBeUndefined();
  });

  // The page's heading has always read "Politique de confidentialité" while
  // its title announced a legal notice. A reviewer sent to check that a
  // privacy policy exists reads the title first, and TikTok rejected the
  // link on 2026-12-13 as invalid. Say the same thing in both places.
  it('announces the privacy policy in the title of the page that is one', () => {
    const meta = staticPageMeta('legal')!;

    expect(meta.title).toContain('Politique de confidentialité');
    expect(meta.description).toMatch(/donn[ée]es/i);
  });
});

describe('titleWithTopic', () => {
  it('leads with the subject and keeps the whole title behind it', () => {
    expect(titleWithTopic(day({ day: '2026-12-11' }), 'Affaire Deranque')).toBe(
      'Affaire Deranque — Revue de presse du vendredi 11 décembre 2026',
    );
  });

  it('takes nothing away to make room', () => {
    // A search result that runs out of width drops the tail, and the tail is
    // what every other day's title repeats. The subject comes first, so it
    // survives being cut off; the date it would have replaced does not have
    // to go.
    const variant = day({ day: '2026-12-11' });
    expect(titleWithTopic(variant, 'Affaire Deranque').endsWith(titleFor(variant))).toBe(true);
  });

  it('keeps a list the title already names', () => {
    const withList = day({ day: '2026-12-11', list: 'coop-medias' });
    expect(titleWithTopic(withList, 'Procès Sarkozy-Kadhafi')).toContain('Coop-médias');
  });
});
