// Retires every spelling of a day's address but the one the site now emits.
//
// Before this, a day could be reached six ways by query string, with or
// without a trailing slash, through the bare `/{day}`, and under any
// misspelling of the French date suffix — all answering 200. Several of those
// named a different address as canonical, which is a hint a crawler may
// override, and one of them named none at all.
//
// Middleware rather than a server route, for the same reason as
// markdown-variant.ts: a Nitro route at these paths would take precedence over
// the Nuxt pages. It runs before that middleware — Nitro orders them by
// filename and `dated-path-redirect` sorts first — so a legacy `.md` address
// is redirected rather than rendered.

import { defineEventHandler, getQuery, sendRedirect } from 'h3';
import {
  MARKDOWN_SUFFIX,
  datedPath,
  dayIsReal,
  legacyVariantFromQuery,
  parseDatedPath,
  variantPath,
} from '../../utils/addresses';

const DAY_ONLY = /^\/(\d{4}-\d{2}-\d{2})\/?$/;

// The retired parameters. Their presence alone is reason to redirect, even
// when they name the default and the path is otherwise right: left in place
// they are a second address for a reading that already has one. Any other
// parameter is left untouched — stripping what a visitor's referrer added is
// not this middleware's business.
const RETIRED_PARAMS = ['liste', 'classement'] as const;

const carriesRetiredParam = (query: Record<string, unknown>): boolean =>
  RETIRED_PARAMS.some((name) => query[name] !== undefined);

// What a visitor's referrer added — utm_*, gclid and the like — travels with
// them. A redirect that dropped it would lose the attribution on every legacy
// inbound link, and those are exactly the addresses external traffic arrives
// on. Only the two retired parameters are removed, because the path now says
// what they said.
const survivingQuery = (query: Record<string, unknown>): string => {
  const kept = Object.entries(query).filter(
    ([name, value]) =>
      !(RETIRED_PARAMS as readonly string[]).includes(name) && value !== undefined,
  );
  const params = new URLSearchParams();
  for (const [name, value] of kept) {
    for (const one of Array.isArray(value) ? value : [value]) params.append(name, String(one));
  }
  const spelled = params.toString();
  return spelled === '' ? '' : `?${spelled}`;
};

// The path as the page will read it: decoded, so a segment spelled with an
// escape is recognised as the slug it spells. The gate is handed the raw
// target, and the comparison at the end of redirectTargetFor is against that
// raw form, so an escaped spelling of a correct address still redirects to
// the plain one rather than standing as a second address for it.
const decodePath = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

// The address this request should have used, or undefined when it already did.
// Computed in one pass from the day, the variant and the suffix, so a request
// that is wrong in several ways at once still resolves in a single hop.
export const redirectTargetFor = (
  path: string,
  query: Record<string, unknown>,
): string | undefined => {
  const decoded = decodePath(path);
  const rest = survivingQuery(query);

  const dayOnly = DAY_ONLY.exec(decoded);
  if (dayOnly?.[1]) {
    // A day the calendar does not have has no correct address to send anyone
    // to. Inventing one produced "actualites-du-Invalid-Date", and worse, sent
    // 31 February to 3 March's content under a self-referencing canonical —
    // a duplicate of the real day, manufactured by the redirect itself.
    if (!dayIsReal(dayOnly[1])) return undefined;
    const { list, ranking } = legacyVariantFromQuery(query);
    return `${datedPath(dayOnly[1])}${variantPath({ day: dayOnly[1], list, ranking })}${rest}`;
  }

  const withoutSlash =
    decoded.length > 1 && decoded.endsWith('/') ? decoded.slice(0, -1) : decoded;
  const parsed = parseDatedPath(withoutSlash);
  // Not a dated address, or one naming no reading this site has: neither is
  // ours to redirect. The second answers 404 at the page, deliberately.
  if (!parsed) return undefined;

  // A query still names the reading only while the retired spelling is in
  // flight; once the path names one, the path wins.
  const fromQuery = legacyVariantFromQuery(query);
  const list = parsed.list === 'fr' ? fromQuery.list : parsed.list;
  const ranking = parsed.ranking ?? fromQuery.ranking;

  const target =
    `${datedPath(parsed.day)}` +
    `${variantPath({ day: parsed.day, list, ranking })}` +
    `${parsed.markdown ? MARKDOWN_SUFFIX : ''}`;

  return target === path && !carriesRetiredParam(query) ? undefined : `${target}${rest}`;
};

// The request target as it arrived, before h3 decoded it.
//
// h3 decodes the path once, up front, and hands every middleware the decoded
// form as `event.path` — keeping the original on the request. Reading
// `event.path` here therefore could not tell `/coop-medias` from
// `/coop%2Dmedias`: both arrived at this gate as the first, it found nothing
// to correct, and the encoded spelling answered 200 as an address of its own.
// Falls back to the decoded path for a runtime that exposes no request.
export const requestTargetFor = (event: {
  path?: string;
  node?: { req?: { originalUrl?: string; url?: string } };
}): string => {
  const req = event.node?.req;
  return req?.originalUrl ?? req?.url ?? event.path ?? '';
};

export default defineEventHandler((event) => {
  const [pathname = ''] = requestTargetFor(event).split('?');
  const target = redirectTargetFor(pathname, getQuery(event) as Record<string, unknown>);
  if (target === undefined) return;
  return sendRedirect(event, target, 301);
});
