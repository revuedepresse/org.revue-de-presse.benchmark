import { describe, expect, it } from 'vitest';
import {
  PUBLISHER_LISTS,
  firstDayOf,
  listFromSlug,
  publisherListFromQuery,
  slugForList,
  withinList,
} from './publisher-lists';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe('publisher lists', () => {
  it('offers French media first, then Coop-médias, then both lists together', () => {
    expect(PUBLISHER_LISTS.map((l) => l.id)).toEqual(['fr', 'coop-medias', 'fr-coop-medias']);
    expect(PUBLISHER_LISTS[2]?.label).toBe('Médias français + Coop-médias');
  });

  it('reads the list from ?liste=, falling back to French media', () => {
    expect(publisherListFromQuery(undefined)).toBe('fr');
    expect(publisherListFromQuery('coop-medias')).toBe('coop-medias');
    expect(publisherListFromQuery('fr-coop-medias')).toBe('fr-coop-medias');
    expect(publisherListFromQuery('unknown')).toBe('fr');
    expect(publisherListFromQuery(['coop-medias'])).toBe('fr');
  });

  it('starts each list on its first collected day', () => {
    expect(firstDayOf('fr')).toEqual(day(2025, 3, 4));
    expect(firstDayOf('coop-medias')).toEqual(day(2025, 3, 4));
    expect(firstDayOf('fr-coop-medias')).toEqual(day(2025, 3, 4));
  });

  it('moves a day before the list began to the list first day', () => {
    expect(withinList(day(2025, 1, 1), 'coop-medias')).toEqual(day(2025, 3, 4));
    expect(withinList(day(2026, 10, 1), 'coop-medias')).toEqual(day(2026, 10, 1));
    expect(withinList(day(2025, 1, 1), 'fr')).toEqual(day(2025, 3, 4));
    expect(withinList(day(2025, 1, 1), 'fr-coop-medias')).toEqual(day(2025, 3, 4));
  });

  it('keeps a day the list covers', () => {
    expect(withinList(day(2026, 10, 30), 'coop-medias')).toEqual(day(2026, 10, 30));
    expect(withinList(day(2026, 10, 1), 'fr')).toEqual(day(2026, 10, 1));
  });
});

describe('list slugs', () => {
  it('gives every list but the French media a slug', () => {
    expect(slugForList('fr')).toBe('');
    expect(slugForList('coop-medias')).toBe('coop-medias');
    expect(slugForList('fr-coop-medias')).toBe('medias-francais-et-coop-medias');
  });

  it('reads a list back from its slug, rejecting anything else', () => {
    expect(listFromSlug('coop-medias')).toBe('coop-medias');
    expect(listFromSlug('medias-francais-et-coop-medias')).toBe('fr-coop-medias');
    expect(listFromSlug('fr-coop-medias')).toBeUndefined();
    expect(listFromSlug('')).toBeUndefined();
    expect(listFromSlug('fr')).toBeUndefined();
  });
});

describe('reading a list from a query', () => {
  // The home page stays query-addressed, and the feeds point at it. They name
  // the list the way the paths do, so the site has one public vocabulary; the
  // id keeps working because links to it are already published.
  it('accepts the slug as well as the id', () => {
    expect(publisherListFromQuery('medias-francais-et-coop-medias')).toBe('fr-coop-medias');
    expect(publisherListFromQuery('fr-coop-medias')).toBe('fr-coop-medias');
    expect(publisherListFromQuery('coop-medias')).toBe('coop-medias');
  });

  it('still falls back to the French media for anything else', () => {
    expect(publisherListFromQuery('nope')).toBe('fr');
    expect(publisherListFromQuery(undefined)).toBe('fr');
  });
});
