// Retires `/sources?liste=` in favour of `/sources/{slug}`.
//
// The sources page shows the roster behind one publisher list: different
// media, a different origin note. Three lists, three documents — but they
// were three query spellings of one address, each claiming itself as
// canonical while the sitemap advertised all three. That is the same
// duplicate-indexing defect the dated pages had, and it is fixed the same
// way: the reading goes in the path, and the query spelling redirects.
//
// Middleware rather than a server route, for the same reason as
// dated-path-redirect.ts: a Nitro route at this path would take precedence
// over the Nuxt page.

import { defineEventHandler, getQuery, sendRedirect } from 'h3';
import { legacyVariantFromQuery, parseSourcesPath, sourcesPath } from '../../utils/addresses';
import { decodePath, requestPathFor } from '../utils/request-target';
import { carriesRetiredParam, survivingQuery } from '../utils/retired-query';

// The address this request should have used, or undefined when it already did
// — and undefined, too, for a segment naming no roster, which is a 404 at the
// page rather than a guess made here.
export const sourcesRedirectTargetFor = (
  path: string,
  query: Record<string, unknown>,
): string | undefined => {
  const decoded = decodePath(path);
  const withoutSlash =
    decoded.length > 1 && decoded.endsWith('/') ? decoded.slice(0, -1) : decoded;

  const parsed = parseSourcesPath(withoutSlash);
  if (!parsed) return undefined;

  // Only an address that names no list yet can take one from the query: once
  // the path names a roster, the path is the address and the query is noise
  // left over from the spelling this replaces. The ranking is dropped either
  // way — there is no ranking in a roster.
  const list = parsed.list === 'fr' ? legacyVariantFromQuery(query).list : parsed.list;
  const target = sourcesPath(list);

  return target === path && !carriesRetiredParam(query)
    ? undefined
    : `${target}${survivingQuery(query)}`;
};

export default defineEventHandler((event) => {
  const target = sourcesRedirectTargetFor(
    requestPathFor(event),
    getQuery(event) as Record<string, unknown>,
  );
  if (target === undefined) return;
  return sendRedirect(event, target, 301);
});
