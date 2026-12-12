// Which link facets a reply carries.
//
// A reply can learn about a link from two places: our own text, when the
// snippet spells a URL out in full, and the quoted post's facets, when the
// upstream composer left only a shortened label behind (see upstreamLinks.ts).
// Both are byte ranges over the reply's final text, so both are assembled here
// rather than at the call site, where the truncation bookkeeping already lives.

import type { LinkRange } from './types.ts';
import { locateLinks, type DisplayLink } from './upstreamLinks.ts';

const overlaps = (a: LinkRange, b: LinkRange): boolean =>
  a.byteStart < b.byteEnd && b.byteStart < a.byteEnd;

export function linkRangesForReply(opts: {
  /** The reply's final text, truncation and appended URL included. */
  text: string;
  /** Facets must end at or before this byte: past it the text was clipped. */
  maxByte: number;
  /** Links our own snippet spells out, with their scheme. */
  ownLinks: LinkRange[];
  /** Shortened label to real destination, recovered from the quoted post. */
  upstream: DisplayLink[];
}): LinkRange[] {
  const out: LinkRange[] = [];

  for (const l of opts.ownLinks) {
    if (l.byteEnd > opts.maxByte) continue;
    out.push(l);
  }

  // A shortened label is only worth a facet when the whole label survived:
  // half a label pointing at the real article would be a link whose text
  // disagrees with where it goes.
  for (const l of locateLinks(opts.text, opts.upstream)) {
    if (l.byteEnd > opts.maxByte) continue;
    if (out.some((kept) => overlaps(kept, l))) continue;
    out.push(l);
  }

  return out;
}
