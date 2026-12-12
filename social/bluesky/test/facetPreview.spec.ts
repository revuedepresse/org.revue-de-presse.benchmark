import { describe, expect, it } from 'vitest';
import { previewFacets } from '../src/facetPreview.ts';

const REAL_URI =
  'https://disclose.ngo/fr/article/derriere-les-parfums-de-loreal-le-travail-des-enfants-en-egypte';

describe('previewFacets', () => {
  it('reports what each facet actually covers, sliced on bytes', () => {
    // Multibyte text before both facets: a character-indexed slice would drift.
    const text = '3. @disclose.ngo — 🔴 Égypte 👇 disclose.ngo/fr/article/d...';
    const linkStart = Buffer.byteLength(text.slice(0, text.indexOf('disclose.ngo/fr')), 'utf8');

    const preview = previewFacets({
      text,
      mentions: [{ handle: 'disclose.ngo', byteStart: 3, byteEnd: 16 }],
      links: [
        { byteStart: linkStart, byteEnd: linkStart + Buffer.byteLength('disclose.ngo/fr/article/d...', 'utf8'), uri: REAL_URI },
      ],
    });

    expect(preview).toEqual([
      { kind: 'mention', byteStart: 3, byteEnd: 16, covers: '@disclose.ngo', handle: 'disclose.ngo' },
      {
        kind: 'link',
        byteStart: linkStart,
        byteEnd: linkStart + Buffer.byteLength('disclose.ngo/fr/article/d...', 'utf8'),
        covers: 'disclose.ngo/fr/article/d...',
        uri: REAL_URI,
      },
    ]);
  });

  // The regression this whole preview exists for: a thread could be dry-run
  // every morning and still hide a link that carries no facet.
  it('flags text that looks like a link but carries no facet', () => {
    const text = '3. @disclose.ngo — À lire en accès libre 👇 disclose.ngo/fr/article/d...';

    const preview = previewFacets({
      text,
      mentions: [{ handle: 'disclose.ngo', byteStart: 3, byteEnd: 16 }],
      links: [],
    });

    const unlinked = preview.filter((p) => p.kind === 'unlinked');
    expect(unlinked).toEqual([
      {
        kind: 'unlinked',
        byteStart: Buffer.byteLength(text.slice(0, text.indexOf('disclose.ngo/fr')), 'utf8'),
        byteEnd: Buffer.byteLength(text, 'utf8'),
        covers: 'disclose.ngo/fr/article/d...',
      },
    ]);
  });

  it('does not flag a link span a facet already covers', () => {
    const text = '3. @mediapart.fr — voir https://www.mediapart.fr/journal/article';
    const byteStart = Buffer.byteLength('3. @mediapart.fr — voir ', 'utf8');

    const preview = previewFacets({
      text,
      mentions: [],
      links: [{ byteStart, byteEnd: Buffer.byteLength(text, 'utf8'), uri: 'https://www.mediapart.fr/journal/article' }],
    });

    expect(preview.filter((p) => p.kind === 'unlinked')).toEqual([]);
  });

  it('does not mistake a handle or a sentence for a link', () => {
    const text = '1. @arretsurimages.net — Un titre, avec une virgule. Et une phrase.';
    const preview = previewFacets({
      text,
      mentions: [{ handle: 'arretsurimages.net', byteStart: 3, byteEnd: 22 }],
      links: [],
    });

    expect(preview.filter((p) => p.kind === 'unlinked')).toEqual([]);
  });

  it('returns nothing for a reply with no facets and no link-like text', () => {
    expect(previewFacets({ text: '2. un titre tout simple', mentions: [], links: [] })).toEqual([]);
  });
});
