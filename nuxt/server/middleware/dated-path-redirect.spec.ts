import { describe, expect, it } from 'vitest';
import { redirectTargetFor } from './dated-path-redirect';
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

  // The gate and the page must read the same string. On the node preset the
  // runtime decodes before middleware runs, so this never fires there and the
  // encoded spelling answers 200 with the plain canonical; an adapter that
  // hands over the raw target gets the redirect instead of a silent second
  // address. Asserted on the raw form because that is the input in question.
  it('recognises a percent-encoded segment and names its plain spelling', () => {
    expect(redirectTargetFor(`${DATED}/coop%2Dmedias`, {})).toBe(`${DATED}/coop-medias`);
    expect(redirectTargetFor(`${DATED}/co%6Fp-medias`, {})).toBe(`${DATED}/coop-medias`);
  });

  // Finding 5: a day that does not exist has no correct target to invent.
  it('declines a day the calendar does not have', () => {
    expect(redirectTargetFor('/9999-99-99', {})).toBeUndefined();
    expect(redirectTargetFor('/2026-02-31', {})).toBeUndefined();
    expect(redirectTargetFor('/2026-02-31/actualites-du-mardi-3-mars-2026', {})).toBeUndefined();
  });
});
