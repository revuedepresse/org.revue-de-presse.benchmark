// Every address the site publishes for a day's top 10, in one place.
//
// A day can be read six ways — three publisher lists, two rankings — and from
// this change on, each of those six has two representations: the HTML page and
// its Markdown variant. Twelve addresses per day, built by four consumers (the
// page's <head>, the Markdown route's canonical header, the sitemap and
// llms.txt). They are built here so the four cannot disagree.
//
// Pure TS, no Vue/Nuxt deps: nuxt.config.ts reaches this through
// sitemap/build-urls.ts.

import { formatYmd, setTimezone } from './dates';
import type { PublisherListId } from './publisher-lists';
import { DEFAULT_RANKING, type RankingChoice } from './rankings';

// The origin the site publishes under. Absolute addresses are built from it,
// so a local or preview build that keeps the production origin links visitors
// straight back to production: navigation leaves the environment under test.
export const PRODUCTION_ORIGIN = 'https://revue-de-presse.org';

export const normalizeOrigin = (value: string | undefined): string => {
  const given = (value ?? '').trim().replace(/\/+$/, '');

  return given === '' ? PRODUCTION_ORIGIN : given;
};

export const SITE_ORIGIN = normalizeOrigin(process.env.NUXT_PUBLIC_SITE_ORIGIN);

export const HIGHLIGHTS_PATH_PREFIX = '/actualites-du-';

// The day still in progress, ranked on the counts collection has gathered so
// far. It is deliberately not a dated address: a dated address names a day that
// has settled, and this one's content changes under the reader. It is kept out
// of the sitemap and asks not to be indexed for the same reason.
export const LIVE_PATH = '/en-direct';

export const liveUrl = (): string => `${SITE_ORIGIN}${LIVE_PATH}`;

// The extension the agent-readiness specification settles on: "Append `.md` to
// the page path." Not `.markdown`, not `.html.md`.
export const MARKDOWN_SUFFIX = '.md';

export const MARKDOWN_CONTENT_TYPE = 'text/markdown; charset=utf-8';

// The site's own ?classement= value for the ranking the API applies by
// default. The default is spelled by its absence in an address, so that a day
// read the ordinary way has exactly one URL rather than two for one ranking.
const DEFAULT_RANKING_QUERY: RankingChoice['id'] =
  DEFAULT_RANKING === 'first-sighting' ? 'premiere-mesure' : 'fin-de-journee';

export type DayVariant = {
  day: string;
  list: PublisherListId;
  // The site's ?classement= value, or undefined for the default ranking.
  ranking?: RankingChoice['id'];
};

// "2026-12-11" -> "jeudi-11-decembre-2026", as the site has always written it.
export const localizeDate = (date: string): string => {
  const event = setTimezone(new Date(date));
  const diacritics = /[̀-ͯ]/g;
  return event
    .toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    .normalize('NFD')
    .replace(diacritics, '')
    .replace(/\s/g, '-');
};

// The query that names a variant. Both dimensions are spelled only when they
// are not the default: the French media need no ?liste= because the API ranks
// them without being asked, and the default ranking needs no ?classement=.
export const variantQuery = (variant: DayVariant): string => {
  const params: string[] = [];
  if (variant.list !== 'fr') params.push(`liste=${variant.list}`);
  if (variant.ranking !== undefined && variant.ranking !== DEFAULT_RANKING_QUERY) {
    params.push(`classement=${variant.ranking}`);
  }
  return params.length > 0 ? `?${params.join('&')}` : '';
};

// "/2026-12-11/actualites-du-jeudi-11-decembre-2026" — no query, no origin.
export const datedPath = (day: string): string =>
  `/${day}${HIGHLIGHTS_PATH_PREFIX}${localizeDate(day)}`;

export const htmlPathFor = (variant: DayVariant): string =>
  `${datedPath(variant.day)}${variantQuery(variant)}`;

export const markdownPathFor = (variant: DayVariant): string =>
  `${datedPath(variant.day)}${MARKDOWN_SUFFIX}${variantQuery(variant)}`;

export const htmlUrlFor = (variant: DayVariant): string =>
  `${SITE_ORIGIN}${htmlPathFor(variant)}`;

export const markdownUrlFor = (variant: DayVariant): string =>
  `${SITE_ORIGIN}${markdownPathFor(variant)}`;

// The HTML address a Markdown variant names as canonical: the same day, the
// same list and the same ranking. Pointing all six variants at one bare URL
// would have four of them claiming to be duplicates of a page showing a
// different list or a different ranking, which is a hint a search engine is
// entitled to ignore — and ignoring it is exactly the duplicate-indexing this
// is here to prevent.
export const canonicalForMarkdown = (variant: DayVariant): string => htmlUrlFor(variant);

// A dated page's own canonical: itself, with a default-valued parameter
// normalised away so ?classement=fin-de-journee and the bare address are not
// two pages. AppShell.vue already reasons this way; this emits it.
export const canonicalForHtml = (variant: DayVariant): string => htmlUrlFor(variant);

// The home page's canonical: the dated page it is showing, never itself.
//
// `/` renders a day's top 10 exactly as that day's page does — the same ten
// publications, the same headline — so the two are one document at two
// addresses, and a crawler that cannot be told which one counts picks for
// itself. It had been picking `/`, which costs the archive: a dated page
// crawled on its own day is folded into the home page and never indexed in
// its own right.
//
// The dated address is the one worth keeping. It is immutable and citable,
// where `/` means something else every morning — the same reason the home
// page's Markdown is the dated Markdown and not an `/index.md`. The cost is
// real and chosen: `/` is the most-linked address on the site, and its
// standing now flows to whichever day it is showing rather than accruing to
// itself. An address that changes what it means cannot also be the thing
// search results point at.
//
// `/` therefore stays out of the sitemap, which lists what is asked to be
// indexed, and no longer includes an address that names another as canonical.
export const canonicalForHome = (variant: DayVariant): string => htmlUrlFor(variant);

// Reads a day's path back. Returns undefined when the path is not a dated
// address, so a caller can tell "not mine" from "mine but malformed".
export const parseDatedPath = (
  path: string,
): { day: string; localizedDate: string; markdown: boolean } | undefined => {
  const m = /^\/(\d{4}-\d{2}-\d{2})\/actualites-du-([^/?#]+?)(\.md)?$/.exec(path);
  if (!m) return undefined;
  const [, day, localizedDate, markdown] = m;
  if (!day || !localizedDate) return undefined;
  return { day, localizedDate, markdown: markdown !== undefined };
};

// True when the path names the day it says it names. The sitemap advertises
// these addresses, so the route has to accept exactly what the builder emits
// and nothing else — a Markdown URL in the sitemap that the route rejects is a
// published 404.
export const datedPathIsWellFormed = (path: string): boolean => {
  const parsed = parseDatedPath(path);
  if (!parsed) return false;
  const day = new Date(`${parsed.day}T00:00:00`);
  if (Number.isNaN(day.getTime()) || formatYmd(day) !== parsed.day) return false;
  return parsed.localizedDate === localizeDate(parsed.day);
};
