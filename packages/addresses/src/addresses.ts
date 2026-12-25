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
import {
  listFromSlug,
  publisherListFromQuery,
  slugForList,
  type PublisherListId,
} from './publisher-lists';
import {
  DEFAULT_RANKING,
  defaultRankingSlug,
  rankingFromSlug,
  type RankingChoice,
} from './rankings';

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
const DEFAULT_RANKING_QUERY: RankingChoice['id'] = defaultRankingSlug(DEFAULT_RANKING);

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

// The segments that name a variant, list first. Both dimensions are spelled
// only when they are not the default: the French media add no segment because
// the API ranks them without being asked, and the default ranking adds none.
//
// Segments rather than a query because a query string is read as a variant of
// the address it hangs off, and each of these readings is a document of its
// own. The two vocabularies are disjoint, so the order is recoverable from the
// values alone and an address never has to spell a default to stay parseable.
export const variantPath = (variant: DayVariant): string => {
  const segments: string[] = [];
  const list = slugForList(variant.list);
  if (list !== '') segments.push(list);
  if (variant.ranking !== undefined && variant.ranking !== DEFAULT_RANKING_QUERY) {
    segments.push(variant.ranking);
  }
  return segments.length > 0 ? `/${segments.join('/')}` : '';
};

// The retired query spelling, for the redirect that retires it. Coercing, as
// the query form always was: an unreadable value fell back to the default
// rather than refusing, and a redirect must send such an address somewhere.
// It accepts a list named by its slug as well as by its id, because the feeds
// now name lists the way the paths do.
export const legacyVariantFromQuery = (
  query: Record<string, unknown>,
): { list: PublisherListId; ranking: RankingChoice['id'] | undefined } => {
  const liste = typeof query.liste === 'string' ? query.liste : undefined;
  const classement = typeof query.classement === 'string' ? query.classement : undefined;
  const list = (liste !== undefined ? listFromSlug(liste) : undefined) ?? publisherListFromQuery(liste);
  const ranking = classement !== undefined ? rankingFromSlug(classement) : undefined;
  return { list, ranking: ranking === DEFAULT_RANKING_QUERY ? undefined : ranking };
};

// "/2026-12-11/actualites-du-jeudi-11-decembre-2026" — no query, no origin.
export const datedPath = (day: string): string =>
  `/${day}${HIGHLIGHTS_PATH_PREFIX}${localizeDate(day)}`;

export const htmlPathFor = (variant: DayVariant): string =>
  `${datedPath(variant.day)}${variantPath(variant)}`;

// `.md` ends the whole address, after the variant segments: the suffix says
// which representation of this reading is wanted, so it cannot sit in front of
// the segments that say which reading.
export const markdownPathFor = (variant: DayVariant): string =>
  `${datedPath(variant.day)}${variantPath(variant)}${MARKDOWN_SUFFIX}`;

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

// The sources page, which names the roster behind each publisher list. Three
// lists, three rosters, three documents — so three addresses, spelled the way
// a dated reading spells its list and defaulting the same way: the French
// media are what the page shows without being asked, so they add no segment.
//
// No ranking segment. A roster is the same roster whichever way the day's
// publications were counted, so a ranking in this address would name a
// difference that does not exist and publish a second address for one page.
export const SOURCES_PATH_PREFIX = '/sources';

export const sourcesPath = (list: PublisherListId): string => {
  const slug = slugForList(list);
  return slug === '' ? SOURCES_PATH_PREFIX : `${SOURCES_PATH_PREFIX}/${slug}`;
};

export const sourcesUrlFor = (list: PublisherListId): string =>
  `${SITE_ORIGIN}${sourcesPath(list)}`;

// Reads a sources address back, or undefined when the path names no roster
// this site has. Strict for the same reason parseDatedPath is: a segment it
// accepted loosely would be a live address the sitemap never advertised.
export const parseSourcesPath = (path: string): { list: PublisherListId } | undefined => {
  if (path === SOURCES_PATH_PREFIX) return { list: 'fr' };
  if (!path.startsWith(`${SOURCES_PATH_PREFIX}/`)) return undefined;

  const rest = path.slice(SOURCES_PATH_PREFIX.length + 1);
  if (rest === '' || rest.includes('/')) return undefined;

  const list = listFromSlug(rest);
  return list === undefined ? undefined : { list };
};

// Reads a day's path back. Returns undefined when the path is not a dated
// address, so a caller can tell "not mine" from "mine but malformed".
// True when the calendar actually has this day. "2026-02-31" parses as a date
// and rolls forward to 3 March, so a shape check alone lets an address claim a
// day that does not exist and then serve another day's content under it.
export const dayIsReal = (day: string): boolean => {
  const parsed = new Date(`${day}T00:00:00`);
  return !Number.isNaN(parsed.getTime()) && formatYmd(parsed) === day;
};

export const parseDatedPath = (
  path: string,
):
  | {
      day: string;
      localizedDate: string;
      markdown: boolean;
      list: PublisherListId;
      ranking: RankingChoice['id'] | undefined;
    }
  | undefined => {
  // The suffix comes off first. Left to the pattern it is ambiguous: a final
  // segment matches `coop-medias.md` whole, so the reading would be read as a
  // list nobody declared rather than as Markdown of a list that exists.
  const markdown = path.endsWith(MARKDOWN_SUFFIX);
  const withoutSuffix = markdown ? path.slice(0, -MARKDOWN_SUFFIX.length) : path;

  const m = /^\/(\d{4}-\d{2}-\d{2})\/actualites-du-([^/?#]+)((?:\/[^/?#]+)*)$/.exec(withoutSuffix);
  if (!m) return undefined;
  const [, day, localizedDate, rest] = m;
  if (!day || !localizedDate) return undefined;
  if (!dayIsReal(day)) return undefined;

  const segments = (rest ?? '').split('/').filter((segment) => segment !== '');
  let list: PublisherListId = 'fr';
  let ranking: RankingChoice['id'] | undefined;

  // At most one segment per dimension, list before ranking, each a slug that
  // is not a default. Anything else is not an address this site emits, and
  // saying so is what keeps a misspelling from being served as a real reading.
  for (const segment of segments) {
    const asList = listFromSlug(segment);
    if (asList !== undefined) {
      if (list !== 'fr' || ranking !== undefined) return undefined;
      list = asList;
      continue;
    }
    const asRanking = rankingFromSlug(segment);
    if (asRanking === undefined || asRanking === DEFAULT_RANKING_QUERY) return undefined;
    if (ranking !== undefined) return undefined;
    ranking = asRanking;
  }

  return { day, localizedDate, markdown, list, ranking };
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
