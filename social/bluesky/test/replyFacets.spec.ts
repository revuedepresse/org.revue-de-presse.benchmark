import { describe, expect, it } from 'vitest';
import { linkRangesForReply } from '../src/replyFacets.ts';

const REAL_URI =
  'https://disclose.ngo/fr/article/derriere-les-parfums-de-loreal-le-travail-des-enfants-en-egypte';

describe('linkRangesForReply', () => {
  it('keeps a link our own text spells out in full', () => {
    const text = '1. @mediapart.fr — un sujet https://www.mediapart.fr/journal/france/article';
    const own = [
      {
        byteStart: Buffer.byteLength('1. @mediapart.fr — un sujet ', 'utf8'),
        byteEnd: Buffer.byteLength(text, 'utf8'),
        uri: 'https://www.mediapart.fr/journal/france/article',
      },
    ];

    expect(
      linkRangesForReply({ text, maxByte: Buffer.byteLength(text, 'utf8'), ownLinks: own, upstream: [] }),
    ).toEqual(own);
  });

  it('makes a shortened upstream link clickable with its real destination', () => {
    const text = '3. @disclose.ngo — 🔴 [ENQUÊTE] À lire en accès libre 👇 disclose.ngo/fr/article/d...';
    const ranges = linkRangesForReply({
      text,
      maxByte: Buffer.byteLength(text, 'utf8'),
      ownLinks: [],
      upstream: [{ display: 'disclose.ngo/fr/article/d...', uri: REAL_URI }],
    });

    const expectedStart = Buffer.byteLength(text.slice(0, text.indexOf('disclose.ngo/fr')), 'utf8');
    expect(ranges).toEqual([
      {
        byteStart: expectedStart,
        byteEnd: expectedStart + Buffer.byteLength('disclose.ngo/fr/article/d...', 'utf8'),
        uri: REAL_URI,
      },
    ]);
  });

  it('drops a link the reply truncation has cut into', () => {
    const text = '3. @disclose.ngo — un titre disclose.ngo/fr/article/d...';
    const full = Buffer.byteLength(text, 'utf8');
    const ranges = linkRangesForReply({
      text,
      // The tail is the appended embed URL, so facets must stop before it.
      maxByte: Buffer.byteLength('3. @disclose.ngo — un titre', 'utf8'),
      ownLinks: [],
      upstream: [{ display: 'disclose.ngo/fr/article/d...', uri: REAL_URI }],
    });

    expect(ranges).toEqual([]);
    expect(full).toBeGreaterThan(Buffer.byteLength('3. @disclose.ngo — un titre', 'utf8'));
  });

  it('does not add a second, overlapping facet for a link already covered', () => {
    const text = '3. @disclose.ngo — voir https://disclose.ngo/fr/article/x';
    const byteStart = Buffer.byteLength('3. @disclose.ngo — voir ', 'utf8');
    const own = [{ byteStart, byteEnd: Buffer.byteLength(text, 'utf8'), uri: 'https://disclose.ngo/fr/article/x' }];

    const ranges = linkRangesForReply({
      text,
      maxByte: Buffer.byteLength(text, 'utf8'),
      ownLinks: own,
      // The same link, as the quoted post displayed it.
      upstream: [{ display: 'https://disclose.ngo/fr/article/x', uri: 'https://disclose.ngo/fr/article/x' }],
    });

    expect(ranges).toEqual(own);
  });

  it('leaves the text alone when the real destination cannot be recovered', () => {
    const text = '3. @disclose.ngo — 👇 disclose.ngo/fr/article/d...';
    expect(
      linkRangesForReply({ text, maxByte: Buffer.byteLength(text, 'utf8'), ownLinks: [], upstream: [] }),
    ).toEqual([]);
  });
});
