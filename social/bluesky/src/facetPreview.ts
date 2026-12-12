// What a reply's facets would be, in a form a person can check before posting.
//
// `--dry-run` used to stop at the rendered text, which is the one thing that
// never reveals a facet problem: a link with no facet looks exactly like a
// link with one. A thread could be dry-run every morning while its links
// quietly rendered as dead characters.
//
// So the preview reports every facet with the text it actually covers, and --
// the part that would have caught that -- every span that reads like a link
// and carries no facet at all.

import type { LinkRange, MentionRange } from './types.ts';

// A host with a path: `disclose.ngo/fr/article/d...`, with or without scheme.
// The path is required, which is what keeps handles (`@disclose.ngo`) and
// ordinary sentence full stops out of the results.
const LINK_LIKE_RE =
  /(?:https?:\/\/)?(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}\/\S*/g;

export type PreviewedFacet =
  | { kind: 'mention'; byteStart: number; byteEnd: number; covers: string; handle: string }
  | { kind: 'link'; byteStart: number; byteEnd: number; covers: string; uri: string }
  | { kind: 'unlinked'; byteStart: number; byteEnd: number; covers: string };

const overlaps = (
  a: { byteStart: number; byteEnd: number },
  b: { byteStart: number; byteEnd: number },
): boolean => a.byteStart < b.byteEnd && b.byteStart < a.byteEnd;

export function previewFacets(opts: {
  text: string;
  mentions: MentionRange[];
  links: LinkRange[];
}): PreviewedFacet[] {
  const bytes = Buffer.from(opts.text, 'utf8');
  // Facet offsets are byte offsets, so what a facet covers has to be read off
  // the bytes; reading it off the string drifts once the text holds an accent.
  const covered = (byteStart: number, byteEnd: number): string =>
    bytes.subarray(byteStart, byteEnd).toString('utf8');

  const out: PreviewedFacet[] = [];

  for (const m of opts.mentions) {
    out.push({
      kind: 'mention',
      byteStart: m.byteStart,
      byteEnd: m.byteEnd,
      covers: covered(m.byteStart, m.byteEnd),
      handle: m.handle,
    });
  }
  for (const l of opts.links) {
    out.push({
      kind: 'link',
      byteStart: l.byteStart,
      byteEnd: l.byteEnd,
      covers: covered(l.byteStart, l.byteEnd),
      uri: l.uri,
    });
  }

  for (const m of opts.text.matchAll(LINK_LIKE_RE)) {
    const charIdx = m.index ?? 0;
    // A handle is not a link, however much the regex would like it to be.
    if (charIdx > 0 && opts.text[charIdx - 1] === '@') continue;
    const byteStart = Buffer.byteLength(opts.text.slice(0, charIdx), 'utf8');
    const span = { byteStart, byteEnd: byteStart + Buffer.byteLength(m[0], 'utf8') };
    if (out.some((f) => overlaps(f, span))) continue;
    out.push({ kind: 'unlinked', ...span, covers: m[0] });
  }

  return out.sort((a, b) => a.byteStart - b.byteStart);
}
