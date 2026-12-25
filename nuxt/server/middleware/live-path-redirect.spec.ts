import { describe, expect, it } from 'vitest';
import { liveRedirectTargetFor } from './live-path-redirect';

describe('liveRedirectTargetFor', () => {
  it('turns the retired query into the segment that replaces it', () => {
    expect(liveRedirectTargetFor('/en-direct', { liste: 'coop-medias' })).toBe(
      '/en-direct/coop-medias',
    );
    expect(liveRedirectTargetFor('/en-direct', { liste: 'medias-francais-et-coop-medias' })).toBe(
      '/en-direct/medias-francais-et-coop-medias',
    );
  });

  it('accepts a list named by its id as well as by its slug', () => {
    expect(liveRedirectTargetFor('/en-direct', { liste: 'medias-francais-et-coop-medias' })).toBe(
      '/en-direct/medias-francais-et-coop-medias',
    );
  });

  it('resolves a trailing slash', () => {
    expect(liveRedirectTargetFor('/en-direct/', {})).toBe('/en-direct');
    expect(liveRedirectTargetFor('/en-direct/coop-medias/', {})).toBe('/en-direct/coop-medias');
  });

  it('corrects an escaped spelling of a segment the site has', () => {
    expect(liveRedirectTargetFor('/en-direct/coop%2Dmedias', {})).toBe('/en-direct/coop-medias');
  });

  it('carries what a referrer added through the redirect', () => {
    expect(liveRedirectTargetFor('/en-direct', { liste: 'coop-medias', utm_source: 'lettre' })).toBe(
      '/en-direct/coop-medias?utm_source=lettre',
    );
  });

  it('leaves an address whose path is already right alone', () => {
    expect(liveRedirectTargetFor('/en-direct', {})).toBeUndefined();
    expect(liveRedirectTargetFor('/en-direct/coop-medias', {})).toBeUndefined();
    expect(liveRedirectTargetFor('/en-direct', { liste: 'medias-francais' })).toBeUndefined();
    expect(liveRedirectTargetFor('/en-direct/coop-medias', { liste: 'medias-francais' })).toBeUndefined();
  });

  it('leaves another page to its own gate', () => {
    expect(liveRedirectTargetFor('/sources', { liste: 'coop-medias' })).toBeUndefined();
    expect(liveRedirectTargetFor('/', { liste: 'coop-medias' })).toBeUndefined();
  });

  it('leaves a segment naming no roster to the page, which answers 404', () => {
    expect(liveRedirectTargetFor('/en-direct/inconnu', {})).toBeUndefined();
    expect(liveRedirectTargetFor('/en-direct/fr', {})).toBeUndefined();
  });

  it('never returns a target that would itself redirect', () => {
    const sources: [string, Record<string, unknown>][] = [
      ['/en-direct', { liste: 'coop-medias' }],
      ['/en-direct', { liste: 'coop-medias', utm_source: 'lettre' }],
      ['/en-direct/', {}],
      ['/en-direct/coop-medias/', {}],
      ['/en-direct/coop%2Dmedias', {}],
    ];

    for (const [path, query] of sources) {
      const target = liveRedirectTargetFor(path, query);
      expect(target, `${path} should redirect`).toBeDefined();

      const [nextPath = '', nextQuery = ''] = (target as string).split('?');
      const reparsed = Object.fromEntries(new URLSearchParams(nextQuery));
      expect(liveRedirectTargetFor(nextPath, reparsed), `${target} redirects again`).toBeUndefined();
    }
  });
});
