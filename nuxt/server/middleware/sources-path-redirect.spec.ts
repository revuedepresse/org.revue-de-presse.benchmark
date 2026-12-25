import { describe, expect, it } from 'vitest';
import { sourcesRedirectTargetFor } from './sources-path-redirect';

describe('sourcesRedirectTargetFor', () => {
  it('turns the retired query into the path segment that replaces it', () => {
    expect(sourcesRedirectTargetFor('/sources', { liste: 'coop-medias' })).toBe(
      '/sources/coop-medias?',
    );
    expect(sourcesRedirectTargetFor('/sources', { liste: 'medias-francais-et-coop-medias' })).toBe(
      '/sources/medias-francais-et-coop-medias?',
    );
  });

  // The feeds and the older links spell the list the way the API does.
  it('accepts a list named by its id as well as by its slug', () => {
    expect(sourcesRedirectTargetFor('/sources', { liste: 'fr-coop-medias' })).toBe(
      '/sources/medias-francais-et-coop-medias?',
    );
  });

  it('drops a query that spells the default, rather than keeping two addresses', () => {
    expect(sourcesRedirectTargetFor('/sources', { liste: 'fr' })).toBe('/sources?');
  });

  // A roster is the same roster however the day's publications were counted.
  it('drops a ranking, which names no difference on this page', () => {
    expect(sourcesRedirectTargetFor('/sources', { classement: 'premiere-mesure' })).toBe('/sources?');
    expect(
      sourcesRedirectTargetFor('/sources', { liste: 'coop-medias', classement: 'premiere-mesure' }),
    ).toBe('/sources/coop-medias?');
  });

  it('strips a trailing slash from an address that is otherwise canonical', () => {
    expect(sourcesRedirectTargetFor('/sources/', {})).toBe('/sources');
    expect(sourcesRedirectTargetFor('/sources/coop-medias/', {})).toBe('/sources/coop-medias');
  });

  it('sends an escaped spelling to the plain one', () => {
    expect(sourcesRedirectTargetFor('/sources/coop%2Dmedias', {})).toBe('/sources/coop-medias');
  });

  it('carries what a referrer added through the redirect', () => {
    expect(sourcesRedirectTargetFor('/sources', { liste: 'coop-medias', utm_source: 'lettre' })).toBe(
      '/sources/coop-medias?utm_source=lettre',
    );
  });

  it('leaves an address that is already the one the site emits', () => {
    expect(sourcesRedirectTargetFor('/sources', {})).toBeUndefined();
    expect(sourcesRedirectTargetFor('/sources/coop-medias', {})).toBeUndefined();
    expect(sourcesRedirectTargetFor('/sources/coop-medias', { utm_source: 'x' })).toBeUndefined();
  });

  // The path already names the reading; a query cannot name another.
  it('lets the path win over a query that disagrees with it', () => {
    expect(sourcesRedirectTargetFor('/sources/coop-medias', { liste: 'fr' })).toBe(
      '/sources/coop-medias?',
    );
  });

  // Not this gate's to redirect: the page answers 404 for it, deliberately.
  it('declines a segment naming no roster', () => {
    expect(sourcesRedirectTargetFor('/sources/inconnu', {})).toBeUndefined();
    expect(sourcesRedirectTargetFor('/sources/coop-medias/premiere-mesure', {})).toBeUndefined();
  });

  it('declines an address that is not the sources page', () => {
    expect(sourcesRedirectTargetFor('/source/123/someone', { liste: 'coop-medias' })).toBeUndefined();
    expect(sourcesRedirectTargetFor('/2026-12-11', { liste: 'coop-medias' })).toBeUndefined();
    expect(sourcesRedirectTargetFor('/', { liste: 'coop-medias' })).toBeUndefined();
  });

  it('never returns a target that would itself redirect', () => {
    const sources: [string, Record<string, unknown>][] = [
      ['/sources', { liste: 'coop-medias' }],
      ['/sources', { liste: 'fr' }],
      ['/sources', { classement: 'premiere-mesure' }],
      ['/sources', { liste: 'coop-medias', classement: 'premiere-mesure' }],
      ['/sources', { liste: 'coop-medias', utm_source: 'lettre' }],
      ['/sources/', {}],
      ['/sources/coop-medias/', {}],
      ['/sources/coop%2Dmedias', {}],
    ];

    for (const [path, query] of sources) {
      const target = sourcesRedirectTargetFor(path, query);
      expect(target, `${path} should redirect`).toBeDefined();

      const [nextPath = '', nextQuery = ''] = (target as string).split('?');
      const reparsed = Object.fromEntries(new URLSearchParams(nextQuery));
      expect(
        sourcesRedirectTargetFor(nextPath, reparsed),
        `${target} redirects again`,
      ).toBeUndefined();
    }
  });
});
