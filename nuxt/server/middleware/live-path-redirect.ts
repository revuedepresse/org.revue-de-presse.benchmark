// Retires `/en-direct?liste=` in favour of `/en-direct/{slug}`.
//
// Middleware rather than a server route: a Nitro route at this path would
// take precedence over the Nuxt page.

import { defineEventHandler, getQuery, sendRedirect } from 'h3';
import { isDefaultList } from '../../utils/publisher-lists';
import { LIVE_PATH, legacyVariantFromQuery, livePath, parseLivePath } from '../../utils/addresses';
import { decodePath, requestPathFor } from '../utils/request-target';
import { survivingQuery } from '../utils/retired-query';

// The address this request should have used, or undefined when it already
// did — and for a segment naming no roster, which answers 404 at the page.
export const liveRedirectTargetFor = (
  path: string,
  query: Record<string, unknown>,
): string | undefined => {
  const decoded = decodePath(path);
  const withoutSlash =
    decoded.length > 1 && decoded.endsWith('/') ? decoded.slice(0, -1) : decoded;

  const parsed = parseLivePath(withoutSlash);
  if (!parsed) return undefined;

  // Only an address naming no roster yet can take one from the query.
  const list = isDefaultList(parsed.list) ? legacyVariantFromQuery(query).list : parsed.list;
  const target = livePath(list);

  // Only a change of path is a redirect: a target that merely drops a retired
  // parameter has it put back by the layer in front of this one.
  return target === path ? undefined : `${target}${survivingQuery(query)}`;
};

export default defineEventHandler((event) => {
  const pathname = requestPathFor(event);
  if (pathname !== LIVE_PATH && !pathname.startsWith(`${LIVE_PATH}/`)) return;

  const target = liveRedirectTargetFor(pathname, getQuery(event) as Record<string, unknown>);
  if (target === undefined) return;

  return sendRedirect(event, target, 301);
});
