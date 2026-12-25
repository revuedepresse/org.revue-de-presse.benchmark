import { describe, expect, it } from 'vitest';
import {
  PUBLISHER_LISTS,
  firstDayOf,
  listFromSlug,
  publisherListFromQuery,
  slugForList,
  withinList,
  uidForList,
  listFromUid,
  PUBLISHER_LIST_IDS,
} from './publisher-lists';
import { PUBLISHER_LIST_UIDS } from './publisher-list-uids.generated';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe('publisher lists', () => {
  it('offers French media first, then Coop-médias, then both lists together', () => {
    expect(PUBLISHER_LISTS.map((l) => l.id)).toEqual(['medias-francais', 'coop-medias', 'medias-francais-et-coop-medias']);
    expect(PUBLISHER_LISTS[2]?.label).toBe('Médias français + Coop-médias');
  });

  it('reads the list from ?liste=, falling back to French media', () => {
    expect(publisherListFromQuery(undefined)).toBe('medias-francais');
    expect(publisherListFromQuery('coop-medias')).toBe('coop-medias');
    expect(publisherListFromQuery('medias-francais-et-coop-medias')).toBe(
      'medias-francais-et-coop-medias',
    );
    expect(publisherListFromQuery('unknown')).toBe('medias-francais');
    expect(publisherListFromQuery(['coop-medias'])).toBe('medias-francais');
  });

  it('starts each list on its first collected day', () => {
    expect(firstDayOf('medias-francais')).toEqual(day(2025, 3, 4));
    expect(firstDayOf('coop-medias')).toEqual(day(2025, 3, 4));
    expect(firstDayOf('medias-francais-et-coop-medias')).toEqual(day(2025, 3, 4));
  });

  it('moves a day before the list began to the list first day', () => {
    expect(withinList(day(2025, 1, 1), 'coop-medias')).toEqual(day(2025, 3, 4));
    expect(withinList(day(2026, 10, 1), 'coop-medias')).toEqual(day(2026, 10, 1));
    expect(withinList(day(2025, 1, 1), 'medias-francais')).toEqual(day(2025, 3, 4));
    expect(withinList(day(2025, 1, 1), 'medias-francais-et-coop-medias')).toEqual(day(2025, 3, 4));
  });

  it('keeps a day the list covers', () => {
    expect(withinList(day(2026, 10, 30), 'coop-medias')).toEqual(day(2026, 10, 30));
    expect(withinList(day(2026, 10, 1), 'medias-francais')).toEqual(day(2026, 10, 1));
  });
});

describe('list slugs', () => {
  it('gives every list but the French media a slug', () => {
    expect(slugForList('medias-francais')).toBe('');
    expect(slugForList('coop-medias')).toBe('coop-medias');
    expect(slugForList('medias-francais-et-coop-medias')).toBe('medias-francais-et-coop-medias');
  });

  it('reads a list back from its slug, rejecting anything else', () => {
    expect(listFromSlug('coop-medias')).toBe('coop-medias');
    expect(listFromSlug('medias-francais-et-coop-medias')).toBe('medias-francais-et-coop-medias');
    expect(listFromSlug('fr-coop-medias')).toBeUndefined();
    expect(listFromSlug('')).toBeUndefined();
    expect(listFromSlug('medias-francais')).toBeUndefined();
  });
});

describe('reading a list from a query', () => {
  it('accepts the slug as well as the id', () => {
    expect(publisherListFromQuery('medias-francais-et-coop-medias')).toBe('medias-francais-et-coop-medias');
    expect(publisherListFromQuery('medias-francais-et-coop-medias')).toBe(
      'medias-francais-et-coop-medias',
    );
    expect(publisherListFromQuery('coop-medias')).toBe('coop-medias');
  });

  it('still falls back to the French media for anything else', () => {
    expect(publisherListFromQuery('nope')).toBe('medias-francais');
    expect(publisherListFromQuery(undefined)).toBe('medias-francais');
  });
});

describe('uidForList', () => {
  it('gives every list a uid of its own', () => {
    const uids = PUBLISHER_LIST_IDS.map((id) => uidForList(id));

    expect(new Set(uids).size).toBe(PUBLISHER_LIST_IDS.length);
    for (const uid of uids) {
      expect(uid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    }
  });

  it('names the uids the API mints, which are the contract between them', () => {
    expect(uidForList('fr')).toBe('dbde0e4b-0635-44a6-a7ed-9968b32beb42');
    expect(uidForList('coop-medias')).toBe('fa641b2b-b947-44af-9c81-cc6048fcd841');
    expect(uidForList('fr-coop-medias')).toBe('143e7a63-8872-4c0d-8482-bdd1f6c60d45');
  });

  it('reads the uid the API answered, not one typed into this file', () => {
    for (const id of PUBLISHER_LIST_IDS) {
      expect(uidForList(id)).toBe(PUBLISHER_LIST_UIDS[id]);
    }
  });

  it('has a uid for every list this site declares', () => {
    expect(Object.keys(PUBLISHER_LIST_UIDS).sort()).toEqual([...PUBLISHER_LIST_IDS].sort());
  });

  it('reads a uid back to the list it names, as the API does', () => {
    for (const id of PUBLISHER_LIST_IDS) {
      expect(listFromUid(uidForList(id))).toBe(id);
    }
  });

  it('reads back nothing for a uid no list has', () => {
    expect(listFromUid('00000000-0000-4000-8000-000000000000')).toBeUndefined();
    expect(listFromUid('')).toBeUndefined();
    expect(listFromUid('coop-medias')).toBeUndefined();
  });

  it('is not the slug a reader sees, nor the id an address used to carry', () => {
    for (const id of PUBLISHER_LIST_IDS) {
      expect(uidForList(id)).not.toBe(id);
      expect(uidForList(id)).not.toBe(slugForList(id));
    }
  });
});

describe('naming', () => {
  it('names each list the way its address does, so there is one spelling', () => {
    for (const list of PUBLISHER_LISTS) {
      if (list.slug !== '') expect(list.id).toBe(list.slug);
    }
  });

  it('still answers to the spellings published links and cron jobs carry', () => {
    expect(publisherListFromQuery('fr')).toBe('medias-francais');
    expect(publisherListFromQuery('fr-coop-medias')).toBe('medias-francais-et-coop-medias');
    expect(uidForList('fr')).toBe(uidForList('medias-francais'));
    expect(uidForList('fr-coop-medias')).toBe(
      uidForList('medias-francais-et-coop-medias'),
    );
  });
});
