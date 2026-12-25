import { describe, expect, it } from 'vitest';
import { redirectTargetFor, requestTargetFor } from './dated-path-redirect';
import { localizeDate } from '../../utils/addresses';

const DAY = '2026-12-11';
const SUFFIX = localizeDate(DAY);
const DATED = `/${DAY}/actualites-du-${SUFFIX}`;

describe('redirectTargetFor', () => {
  it('turns a legacy query form into its path, in one hop', () => {
    expect(
      redirectTargetFor(DATED, { liste: 'fr-coop-medias', classement: 'premiere-mesure' }),
    ).toBe(`${DATED}/medias-francais-et-coop-medias/premiere-mesure`);
    expect(redirectTargetFor(DATED, { liste: 'coop-medias' })).toBe(`${DATED}/coop-medias`);
    expect(redirectTargetFor(DATED, { classement: 'premiere-mesure' })).toBe(
      `${DATED}/premiere-mesure`,
    );
  });

  it('drops a query that spells a default, rather than keeping two addresses', () => {
    expect(redirectTargetFor(DATED, { liste: 'fr' })).toBe(DATED);
    expect(redirectTargetFor(DATED, { classement: 'fin-de-journee' })).toBe(DATED);
  });

  it('resolves a query form that also has a trailing slash in one hop', () => {
    expect(redirectTargetFor(`${DATED}/`, { liste: 'coop-medias' })).toBe(`${DATED}/coop-medias`);
  });

  it('strips a trailing slash from an address that is otherwise canonical', () => {
    expect(redirectTargetFor(`${DATED}/coop-medias/`, {})).toBe(`${DATED}/coop-medias`);
  });

  it('sends a bare day to its dated address', () => {
    expect(redirectTargetFor(`/${DAY}`, {})).toBe(DATED);
    expect(redirectTargetFor(`/${DAY}/`, {})).toBe(DATED);
  });

  it('carries a legacy query through a bare day in one hop', () => {
    expect(redirectTargetFor(`/${DAY}`, { liste: 'coop-medias' })).toBe(`${DATED}/coop-medias`);
  });

  it('corrects a localized date that does not name the day', () => {
    expect(redirectTargetFor(`/${DAY}/actualites-du-n-importe-quoi`, {})).toBe(DATED);
    expect(redirectTargetFor(`/${DAY}/actualites-du-n-importe-quoi/coop-medias`, {})).toBe(
      `${DATED}/coop-medias`,
    );
  });

  it('corrects a Markdown address the same way, keeping the suffix last', () => {
    expect(redirectTargetFor(`${DATED}.md`, { liste: 'coop-medias' })).toBe(
      `${DATED}/coop-medias.md`,
    );
  });

  it('leaves a canonical address alone', () => {
    expect(redirectTargetFor(DATED, {})).toBeUndefined();
    expect(redirectTargetFor(`${DATED}/coop-medias/premiere-mesure`, {})).toBeUndefined();
    expect(redirectTargetFor(`${DATED}.md`, {})).toBeUndefined();
  });

  it('leaves alone what is not a dated address at all', () => {
    expect(redirectTargetFor('/sources', { liste: 'coop-medias' })).toBeUndefined();
    expect(redirectTargetFor('/', { liste: 'coop-medias' })).toBeUndefined();
    expect(redirectTargetFor('/llms.txt', {})).toBeUndefined();
  });

  it('does not redirect an unknown segment — that is a 404', () => {
    expect(redirectTargetFor(`${DATED}/pas-une-liste`, {})).toBeUndefined();
    expect(redirectTargetFor(`${DATED}/coop-medias/coop-medias`, {})).toBeUndefined();
  });

  it('never returns a target that would itself redirect', () => {
    const sources = [
      [DATED, { liste: 'fr-coop-medias', classement: 'premiere-mesure' }],
      [`${DATED}/`, { liste: 'coop-medias' }],
      [`/${DAY}`, { liste: 'coop-medias' }],
      [`/${DAY}/`, {}],
      [`/${DAY}/actualites-du-n-importe-quoi`, {}],
      [`${DATED}.md`, { liste: 'coop-medias' }],
    ] as const;
    for (const [path, query] of sources) {
      const target = redirectTargetFor(path, query);
      expect(target).toBeDefined();
      expect(redirectTargetFor(target as string, {})).toBeUndefined();
    }
  });

  // Finding 2: external traffic arrives on these addresses.
  it('carries parameters it did not retire through the redirect', () => {
    expect(redirectTargetFor(DATED, { liste: 'coop-medias', utm_source: 'newsletter' })).toBe(
      `${DATED}/coop-medias?utm_source=newsletter`,
    );
    expect(redirectTargetFor(`${DATED}/`, { gclid: 'abc' })).toBe(`${DATED}?gclid=abc`);
    expect(redirectTargetFor(`/${DAY}`, { utm_source: 'x', utm_medium: 'y' })).toBe(
      `${DATED}?utm_source=x&utm_medium=y`,
    );
  });

  // Asserted on the raw form because that is the input in question: the gate
  // has to read the target as it arrived, not as the runtime rewrote it.
  it('recognises a percent-encoded segment and names its plain spelling', () => {
    expect(redirectTargetFor(`${DATED}/coop%2Dmedias`, {})).toBe(`${DATED}/coop-medias`);
    expect(redirectTargetFor(`${DATED}/co%6Fp-medias`, {})).toBe(`${DATED}/coop-medias`);
    expect(redirectTargetFor(`/${DAY}/actualites-du-${SUFFIX.replace(/-/g, '%2D')}`, {})).toBe(DATED);
  });

  // Finding 5: a day that does not exist has no correct target to invent.
  it('declines a day the calendar does not have', () => {
    expect(redirectTargetFor('/9999-99-99', {})).toBeUndefined();
    expect(redirectTargetFor('/2026-02-31', {})).toBeUndefined();
    expect(redirectTargetFor('/2026-02-31/actualites-du-mardi-3-mars-2026', {})).toBeUndefined();
  });
});

// Which string the gate reads. h3 decodes the path before any middleware runs
// and keeps the target it arrived as on the request, so `event.path` cannot
// tell `/coop-medias` from `/coop%2Dmedias`: both read as the first, the gate
// finds nothing to correct, and the encoded spelling answers 200 under an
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

  it('falls back to the decoded path where no request is exposed', () => {
    expect(requestTargetFor({ path: `${DATED}/coop-medias` })).toBe(`${DATED}/coop-medias`);
    expect(requestTargetFor({})).toBe('');
  });
});
