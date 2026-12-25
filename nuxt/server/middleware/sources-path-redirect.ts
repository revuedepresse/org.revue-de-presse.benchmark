// Retires `/sources?liste=` in favour of `/sources/{slug}`.
//
// Middleware rather than a server route: a Nitro route at this path would
// take precedence over the Nuxt page.

import { defineEventHandler, getQuery, sendRedirect } from 'h3';
import { legacyVariantFromQuery, parseSourcesPath, sourcesPath } from '../../utils/addresses';
import { decodePath, requestPathFor } from '../utils/request-target';
import { survivingQuery } from '../utils/retired-query';

// The address this request should have used, or undefined when it already
// did — and for a segment naming no roster, which answers 404 at the page.
export const sourcesRedirectTargetFor = (
  path: string,
  query: Record<string, unknown>,
): string | undefined => {
  const decoded = decodePath(path);
  const withoutSlash =
    decoded.length > 1 && decoded.endsWith('/') ? decoded.slice(0, -1) : decoded;

  const parsed = parseSourcesPath(withoutSlash);
  if (!parsed) return undefined;

  // Only an address naming no roster yet can take one from the query. The
  // ranking is dropped either way: a roster has none.
  const list = parsed.list === 'fr' ? legacyVariantFromQuery(query).list : parsed.list;
  const target = sourcesPath(list);

  // The path, not the query, decides whether to redirect. A target that drops
  // a retired parameter without moving the path has it put back by the layer
  // in front of this one, and the request arrives again unchanged.
  return target === path ? undefined : `${target}${survivingQuery(query)}`;
};

export default defineEventHandler((event) => {
  const target = sourcesRedirectTargetFor(
    requestPathFor(event),
    getQuery(event) as Record<string, unknown>,
  );
  if (target === undefined) return;
  return sendRedirect(event, target, 301);
});
