import { describe, expect, it } from 'vitest';
import { requestPathFor, requestTargetFor } from './request-target';

const DATED = '/2026-12-11/actualites-du-jeudi-11-decembre-2026';

// Which string a gate reads. h3 decodes the path before any middleware runs
// and keeps the target it arrived as on the request, so `event.path` cannot
// tell `/coop-medias` from `/coop%2Dmedias`: both read as the first, the gate
// finds nothing to correct, and the escaped spelling answers 200 under an
// address of its own.
describe('requestTargetFor', () => {
  it('reads the target as it arrived, not as the runtime decoded it', () => {
    expect(
      requestTargetFor({
        path: `${DATED}/coop-medias`,
        node: { req: { originalUrl: `${DATED}/coop%2Dmedias`, url: `${DATED}/coop%2Dmedias` } },
      }),
    ).toBe(`${DATED}/coop%2Dmedias`);
  });

  it('falls back to the request url, then to the decoded path', () => {
    expect(requestTargetFor({ path: '/decoded', node: { req: { url: '/raw' } } })).toBe('/raw');
    expect(requestTargetFor({ path: `${DATED}/coop-medias` })).toBe(`${DATED}/coop-medias`);
    expect(requestTargetFor({})).toBe('');
  });
});

describe('requestPathFor', () => {
  it('cuts the query off the raw target', () => {
    expect(
      requestPathFor({ node: { req: { originalUrl: `${DATED}?liste=coop-medias&utm_source=x` } } }),
    ).toBe(DATED);
    expect(requestPathFor({ path: '/sources' })).toBe('/sources');
  });
});
