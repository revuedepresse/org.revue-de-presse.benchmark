import { describe, expect, it } from 'vitest';
import {
  MARKDOWN_SUFFIX,
  SITE_ORIGIN,
  canonicalForHome,
  canonicalForHtml,
  canonicalForMarkdown,
  datedPath,
  datedPathIsWellFormed,
  htmlPathFor,
  htmlUrlFor,
  localizeDate,
  markdownPathFor,
  markdownUrlFor,
  parseDatedPath,
  variantQuery,
  normalizeOrigin,
  PRODUCTION_ORIGIN,
} from './addresses';

const DAY = '2026-12-11';
// The suffix depends on the resolved timezone, so derive it rather than hardcode.
const SUFFIX = localizeDate(DAY);

describe('the origin addresses are built from', () => {
  it('is production when nothing is configured', () => {
    expect(normalizeOrigin(undefined)).toBe(PRODUCTION_ORIGIN);
    expect(normalizeOrigin('')).toBe(PRODUCTION_ORIGIN);
    expect(normalizeOrigin('   ')).toBe(PRODUCTION_ORIGIN);
  });

  it('takes the origin it is given, so a preview links to itself', () => {
    expect(normalizeOrigin('https://deploy-preview-42--revue-de-presse.netlify.app')).toBe(
      'https://deploy-preview-42--revue-de-presse.netlify.app',
    );
    expect(normalizeOrigin('https://local.revue-de-presse.org')).toBe('https://local.revue-de-presse.org');
  });

  it('drops a trailing slash, which would otherwise double up in every address', () => {
    expect(normalizeOrigin('https://local.revue-de-presse.org/')).toBe('https://local.revue-de-presse.org');
    expect(normalizeOrigin('https://local.revue-de-presse.org///')).toBe('https://local.revue-de-presse.org');
  });

  it('builds a day address on whatever origin it was given', () => {
    expect(htmlUrlFor({ day: '2025-03-04', list: 'fr' }).startsWith(SITE_ORIGIN)).toBe(true);
  });
});

describe('variantQuery', () => {
  it('spells nothing for the French media on the default ranking', () => {
    expect(variantQuery({ day: DAY, list: 'fr' })).toBe('');
    expect(variantQuery({ day: DAY, list: 'fr', ranking: 'fin-de-journee' })).toBe('');
  });

  it('names a list that is not the French media', () => {
    expect(variantQuery({ day: DAY, list: 'coop-medias' })).toBe('?liste=coop-medias');
  });

  it('names a ranking only when it is not the default', () => {
    expect(variantQuery({ day: DAY, list: 'fr', ranking: 'premiere-mesure' })).toBe(
      '?classement=premiere-mesure',
    );
  });

  it('names both when both differ', () => {
    expect(
      variantQuery({ day: DAY, list: 'fr-coop-medias', ranking: 'premiere-mesure' }),
    ).toBe('?liste=fr-coop-medias&classement=premiere-mesure');
  });
});

describe('paths', () => {
  it('writes the dated path the way the site always has', () => {
    expect(datedPath(DAY)).toBe(`/${DAY}/actualites-du-${SUFFIX}`);
  });

  it('appends .md to the page path, keeping the query after it', () => {
    expect(markdownPathFor({ day: DAY, list: 'coop-medias' })).toBe(
      `/${DAY}/actualites-du-${SUFFIX}${MARKDOWN_SUFFIX}?liste=coop-medias`,
    );
  });

  it('builds absolute URLs on the site origin', () => {
    expect(htmlUrlFor({ day: DAY, list: 'fr' })).toBe(`${SITE_ORIGIN}${htmlPathFor({ day: DAY, list: 'fr' })}`);
    expect(markdownUrlFor({ day: DAY, list: 'fr' })).toBe(
      `${SITE_ORIGIN}${markdownPathFor({ day: DAY, list: 'fr' })}`,
    );
  });
});

describe('canonicalForMarkdown', () => {
  it('points at the HTML page of the same list and ranking, not a bare one', () => {
    const variant = { day: DAY, list: 'coop-medias' as const, ranking: 'premiere-mesure' as const };
    expect(canonicalForMarkdown(variant)).toBe(
      `${SITE_ORIGIN}/${DAY}/actualites-du-${SUFFIX}?liste=coop-medias&classement=premiere-mesure`,
    );
  });

  it('never points at the .md itself', () => {
    const variant = { day: DAY, list: 'fr' as const };
    expect(canonicalForMarkdown(variant)).not.toContain('.md');
  });
});

describe('parseDatedPath', () => {
  it('reads a day and tells HTML from Markdown', () => {
    expect(parseDatedPath(`/${DAY}/actualites-du-${SUFFIX}`)).toEqual({
      day: DAY,
      localizedDate: SUFFIX,
      markdown: false,
    });
    expect(parseDatedPath(`/${DAY}/actualites-du-${SUFFIX}.md`)).toEqual({
      day: DAY,
      localizedDate: SUFFIX,
      markdown: true,
    });
  });

  it('declines what is not a dated address', () => {
    expect(parseDatedPath('/llms.txt')).toBeUndefined();
    expect(parseDatedPath('/sources')).toBeUndefined();
    expect(parseDatedPath('/')).toBeUndefined();
    expect(parseDatedPath('/2026-12-11')).toBeUndefined();
  });
});

describe('datedPathIsWellFormed', () => {
  it('accepts an address the builder itself emits', () => {
    const markdownPath = markdownPathFor({ day: DAY, list: 'fr' });
    const [markdownPathname = markdownPath] = markdownPath.split('?');
    expect(datedPathIsWellFormed(markdownPathname)).toBe(true);
    expect(datedPathIsWellFormed(htmlPathFor({ day: DAY, list: 'fr' }))).toBe(true);
  });

  it('rejects a day whose French suffix names another day', () => {
    expect(datedPathIsWellFormed(`/${DAY}/actualites-du-lundi-1-janvier-2024.md`)).toBe(false);
  });

  it('rejects an impossible day', () => {
    expect(datedPathIsWellFormed('/2026-02-31/actualites-du-whatever.md')).toBe(false);
  });
});

describe('canonicalForHome', () => {
  it('names the dated page it is showing, not itself', () => {
    expect(canonicalForHome({ day: '2026-12-12', list: 'fr', ranking: 'fin-de-journee' })).toBe(
      'https://revue-de-presse.org/2026-12-12/actualites-du-samedi-12-decembre-2026',
    );
  });

  it('keeps a non-default list and ranking, so each reading names its own page', () => {
    expect(
      canonicalForHome({ day: '2026-12-12', list: 'coop-medias', ranking: 'premiere-mesure' }),
    ).toBe(
      'https://revue-de-presse.org/2026-12-12/actualites-du-samedi-12-decembre-2026' +
        '?liste=coop-medias&classement=premiere-mesure',
    );
  });

  it('carries the day, so the address it names stops meaning this one tomorrow', () => {
    const a = canonicalForHome({ day: '2026-12-12', list: 'fr', ranking: 'fin-de-journee' });
    const b = canonicalForHome({ day: '2024-01-01', list: 'fr', ranking: 'fin-de-journee' });
    expect(a).not.toBe(b);
  });

  it('names exactly what the dated page names for itself', () => {
    const variant = { day: '2026-12-12', list: 'coop-medias', ranking: 'premiere-mesure' } as const;
    expect(canonicalForHome(variant)).toBe(canonicalForHtml(variant));
  });
});
