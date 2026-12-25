import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RANKING,
  RANKING_CHOICES,
  RANKING_SLUGS,
  rankingFromQuery,
  rankingFromSlug,
  resolveDefaultRanking,
  defaultRankingSlug,
  requestedRanking,
  selectedRankingChoice,
} from './rankings';

describe('rankings', () => {
  it('maps ?classement= to the API ranking', () => {
    expect(rankingFromQuery('premiere-mesure')).toBe('first-sighting');
    expect(rankingFromQuery('fin-de-journee')).toBe('end-of-day');
  });

  it('leaves the choice to the API default otherwise', () => {
    expect(rankingFromQuery(undefined)).toBeUndefined();
    expect(rankingFromQuery('unknown')).toBeUndefined();
    expect(rankingFromQuery(['fin-de-journee'])).toBeUndefined();
  });
});

describe('ranking picker', () => {
  it('offers the end-of-day ranking first, then the first measurement', () => {
    expect(RANKING_CHOICES).toEqual([
      { id: 'fin-de-journee', label: 'Fin de journée' },
      { id: 'premiere-mesure', label: 'Première mesure' },
    ]);
  });

  it('selects the ranking asked for in the address', () => {
    expect(selectedRankingChoice('premiere-mesure', 'end-of-day')).toBe('premiere-mesure');
    expect(selectedRankingChoice('fin-de-journee', 'first-sighting')).toBe('fin-de-journee');
  });

  it('selects the configured default otherwise', () => {
    expect(selectedRankingChoice(undefined, 'first-sighting')).toBe('premiere-mesure');
    expect(selectedRankingChoice('unknown', 'end-of-day')).toBe('fin-de-journee');
    expect(selectedRankingChoice(undefined, 'not-a-ranking')).toBe('fin-de-journee');
  });

  it('defaults to the end-of-day ranking, like the API', () => {
    expect(DEFAULT_RANKING).toBe('end-of-day');
    expect(selectedRankingChoice(undefined)).toBe('fin-de-journee');
    expect(selectedRankingChoice(undefined, '')).toBe('fin-de-journee');
  });
});

describe('ranking asked of the API', () => {
  it('leaves the default ranking to the API, so the default view has one cache key', () => {
    expect(requestedRanking(undefined)).toBeUndefined();
    expect(requestedRanking('fin-de-journee')).toBeUndefined();
    expect(requestedRanking('fin-de-journee', 'end-of-day')).toBeUndefined();
  });

  it('asks for the other ranking explicitly', () => {
    expect(requestedRanking('premiere-mesure')).toBe('first-sighting');
    expect(requestedRanking('fin-de-journee', 'first-sighting')).toBe('end-of-day');
    expect(requestedRanking('unknown')).toBeUndefined();
  });
});

describe('ranking slugs', () => {
  it('lists every ranking the path may name', () => {
    expect([...RANKING_SLUGS]).toEqual(['fin-de-journee', 'premiere-mesure']);
  });

  it('reads a ranking back from its slug, rejecting anything else', () => {
    expect(rankingFromSlug('premiere-mesure')).toBe('premiere-mesure');
    expect(rankingFromSlug('fin-de-journee')).toBe('fin-de-journee');
    expect(rankingFromSlug('end-of-day')).toBeUndefined();
    expect(rankingFromSlug('')).toBeUndefined();
  });
});

describe('the default ranking the addresses are built from', () => {
  // The address vocabulary and the pages must agree on which ranking is the
  // default, because the default is the one spelled by absence. If they
  // disagree, the bare address and the one naming the other ranking serve the
  // same content under two self-referencing canonicals — the duplicate the
  // path migration exists to remove — and the genuinely distinct reading
  // becomes unaddressable.
  it('is read from the same place the pages read it', () => {
    expect(DEFAULT_RANKING).toBe(resolveDefaultRanking(undefined));
    expect(resolveDefaultRanking('first-sighting')).toBe('first-sighting');
    expect(resolveDefaultRanking('end-of-day')).toBe('end-of-day');
    expect(resolveDefaultRanking('nonsense')).toBe('end-of-day');
  });

  it('names the slug that must never appear in an address', () => {
    expect(defaultRankingSlug('end-of-day')).toBe('fin-de-journee');
    expect(defaultRankingSlug('first-sighting')).toBe('premiere-mesure');
  });
});
