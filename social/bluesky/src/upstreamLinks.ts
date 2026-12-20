// Recovers the real destination of a link that the upstream post shows only in
// shortened form.
//
// When a Bluesky post contains a long URL, the composer stores a *display*
// form in the record's text -- `disclose.ngo/fr/article/d...` -- and keeps the
// real destination in a `app.bsky.richtext.facet#link` facet over those bytes.
// The text alone is therefore not a URL: it is a label. Our upstream API hands
// us `text` and nothing else, so a reply quoting such a post used to render
// those characters as dead text, looking like a mangled link.
//
// This module asks the PDS for the quoted post and reads its link facets back,
// giving (display text, real URI) pairs we can re-attach to our own reply.

import { logger } from '@revue-de-presse/social-shared/logger';
import type { LinkRange } from './types.ts';

// A bsky.app post permalink: /profile/<handle or did>/post/<record key>.
const POST_URL_RE = /^https:\/\/bsky\.app\/profile\/([^/]+)\/post\/([A-Za-z0-9._~-]+)\/?$/;

const LINK_FACET_TYPE = 'app.bsky.richtext.facet#link';

/** The shortened text as it appears in the post, and where it really points. */
export type DisplayLink = { display: string; uri: string };

type Facet = {
  index?: { byteStart?: number; byteEnd?: number };
  features?: { $type?: string; uri?: string }[];
};

export type PostFetcher = {
  resolveHandle: (args: { handle: string }) => Promise<{ data: { did?: string } }>;
  getPosts: (args: { uris: string[] }) => Promise<{
    data: { posts?: { record?: { text?: string; facets?: Facet[] } }[] };
  }>;
};

export type UpstreamLinkResolver = {
  linksFor: (postUrl: string) => Promise<DisplayLink[]>;
};

export function parsePostUrl(url: string): { handle: string; rkey: string } | null {
  const m = POST_URL_RE.exec(url);
  if (!m) return null;
  return { handle: m[1], rkey: m[2] };
}

// Facet offsets are byte offsets into the UTF-8 encoding of the text, so the
// slice has to happen on bytes; slicing the string would drift on every
// accent and emoji before the link.
function sliceByBytes(text: string, byteStart: number, byteEnd: number): string {
  return Buffer.from(text, 'utf8').subarray(byteStart, byteEnd).toString('utf8');
}

/**
 * Where each display text sits in `text`, as byte offsets, paired with the real
 * URI. A display text absent from `text` -- our own truncation dropped it, or
 * the snippet never contained it -- yields no range rather than a guess.
 */
export function locateLinks(text: string, links: DisplayLink[]): LinkRange[] {
  const out: LinkRange[] = [];
  for (const { display, uri } of links) {
    if (display.length === 0) continue;
    const idx = text.indexOf(display);
    if (idx < 0) continue;
    const byteStart = Buffer.byteLength(text.slice(0, idx), 'utf8');
    out.push({ byteStart, byteEnd: byteStart + Buffer.byteLength(display, 'utf8'), uri });
  }
  return out;
}

export function createUpstreamLinkResolver(agent: PostFetcher): UpstreamLinkResolver {
  const cache = new Map<string, DisplayLink[]>();

  return {
    async linksFor(postUrl: string): Promise<DisplayLink[]> {
      const cached = cache.get(postUrl);
      if (cached) return cached;

      const parsed = parsePostUrl(postUrl);
      if (!parsed) return [];

      let links: DisplayLink[] = [];
      try {
        let did: string | null = parsed.handle.startsWith('did:') ? parsed.handle : null;
        if (!did) {
          const resolved = await agent.resolveHandle({ handle: parsed.handle });
          did = resolved?.data?.did ?? null;
        }
        if (!did) {
          logger.warn({ postUrl }, 'upstreamLinks: handle did not resolve; reply keeps its plain text');
          cache.set(postUrl, links);
          return links;
        }

        const res = await agent.getPosts({ uris: [`at://${did}/app.bsky.feed.post/${parsed.rkey}`] });
        const record = res?.data?.posts?.[0]?.record;
        const text = record?.text ?? '';
        if (text.length > 0) {
          for (const facet of record?.facets ?? []) {
            const byteStart = facet.index?.byteStart;
            const byteEnd = facet.index?.byteEnd;
            if (typeof byteStart !== 'number' || typeof byteEnd !== 'number') continue;
            const feature = facet.features?.find(
              (f) => f.$type === LINK_FACET_TYPE && typeof f.uri === 'string' && f.uri.length > 0,
            );
            if (!feature?.uri) continue;
            const display = sliceByBytes(text, byteStart, byteEnd);
            if (display.length === 0) continue;
            links.push({ display, uri: feature.uri });
          }
        }
      } catch (err) {
        logger.warn({ postUrl, err }, 'upstreamLinks: fetching the quoted post failed; reply keeps its plain text');
        links = [];
      }

      cache.set(postUrl, links);
      return links;
    },
  };
}
