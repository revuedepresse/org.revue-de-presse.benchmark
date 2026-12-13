// Pure TS — no Vue/Nuxt deps — so nuxt.config.ts can import this directly.
// Mirrors legacy/mixins/date.ts, legacy/mixins/api.ts (HIGHLIGHTS_PATH_PREFIX,
// localizeDate), and legacy/nuxt.config.ts lines 72-107 (days()).
//
// Timezone note: localizeDate uses the runtime's resolved timezone. On Netlify
// (UTC) the human-readable suffix renders in UTC, matching legacy build-time
// behaviour. Pin it in utils/dates.ts if drift is observed in production.

import { PUBLISHER_LISTS, PUBLISHER_LIST_IDS } from '../utils/publisher-lists';
import { formatYmd, now, setTimezone, yesterday } from '../utils/dates';
import { RANKING_CHOICES } from '../utils/rankings';
import {
  HIGHLIGHTS_PATH_PREFIX,
  datedPath,
  localizeDate,
  markdownPathFor,
} from '../utils/addresses';

// Re-exported so that this module's callers keep addressing day arithmetic and
// day addresses through the module they already import.
export { formatYmd, now, setTimezone, yesterday };
export { HIGHLIGHTS_PATH_PREFIX, localizeDate };

// Every page can be read through another publisher list, with ?liste=<id>: the
// day is the same, the top 10 is not, so each is an address of its own. The
// French media carry no parameter — they are what the site shows without one —
// so the queries below are the other lists', and '' stands for the French media
// wherever the three are walked together.
export const LIST_QUERIES: string[] = [
  '',
  ...PUBLISHER_LISTS.filter((list) => list.id !== 'fr').map((list) => `?liste=${list.id}`),
];

export const SITEMAP_MIN_DATE = '04 Mar 2025 00:00:00 GMT';

// @nuxtjs/sitemap accepts priority only in tenths, so the type says tenths:
// a stray 0.75 is a silently dropped attribute, not a rounding.
export type SitemapPriority = 0 | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.7 | 0.8 | 0.9 | 1;

export type SitemapUrl = {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: SitemapPriority;
};

export const days = (until: Date | undefined = undefined): string[] => {
  // Inclusive walk from SITEMAP_MIN_DATE up to and including upTo. The
  // legacy do-while overshot by one (pushed upTo+1 before checking),
  // which leaked today into the sitemap. Pre-check stops at upTo exactly.
  const upTo = until ?? yesterday();
  const out: Date[] = [];
  let cursor = setTimezone(new Date(Date.parse(SITEMAP_MIN_DATE)));
  while (cursor <= upTo) {
    out.push(cursor);
    cursor = setTimezone(
      new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1),
    );
  }

  return out.map((d) => `/${formatYmd(d)}`);
};

// The dated address of a day, as the site writes it: /2026-11-14/actualites-du-…
// `days()` yields '/2026-11-14'; addresses are built from the bare day.
const datedLoc = (d: string): string => datedPath(d.replace('/', ''));

// Every variant of a day that is an address of its own: three publisher lists
// times two rankings. The default ranking is spelled by its absence, so a list
// contributes the bare address and one ?classement= address — six per day, not
// nine and not three.
export const DAY_VARIANTS: { list: (typeof PUBLISHER_LIST_IDS)[number]; ranking?: 'fin-de-journee' | 'premiere-mesure' }[] =
  PUBLISHER_LIST_IDS.flatMap((list) =>
    RANKING_CHOICES.map((choice) => ({ list, ranking: choice.id })),
  );

export const buildLegacySitemapUrls = (): SitemapUrl[] => {
  const yest = yesterday();
  const yestStr = formatYmd(yest);
  const yestIso = yest.toISOString();
  const sourcesLastmod = new Date('2025-03-08').toISOString();

  // The home page, yesterday's top 10 and the sources, once per list.
  const perList: SitemapUrl[] = LIST_QUERIES.flatMap((query) => [
    { loc: `/${query}`, changefreq: 'daily' as const, lastmod: yestIso },
    { loc: `${datedLoc(`/${yestStr}`)}${query}`, changefreq: 'daily' as const, lastmod: yestIso },
    { loc: `/sources${query}`, lastmod: sourcesLastmod },
  ]);

  const fixed: SitemapUrl[] = [
    ...perList,
    { loc: '/mentions-legales', lastmod: new Date('2026-05-27').toISOString() },
    { loc: '/conditions-utilisation', lastmod: new Date('2026-05-27').toISOString() },
    { loc: '/nous-contacter',   lastmod: new Date('2023-03-02').toISOString() },
    { loc: '/nous-soutenir',    lastmod: new Date('2023-03-07').toISOString() },
    // The newsletter pages (/lettre-quotidienne…) are reachable but stay out
    // of the sitemap until they are advertised (see nuxt.config.ts).
  ];

  const datedDays = days().filter((d) => d !== `/${yestStr}`);

  // The day's close, which is what the HTML and the Markdown both report as
  // their last modification: the two representations of one day must not claim
  // different dates.
  const closeOf = (d: string): string => {
    const day = new Date(d.replace('/', ''));
    day.setTime(day.getTime() + 23 * 60 * 60 * 1000);
    return day.toISOString();
  };

  const dated = (query: string): SitemapUrl[] =>
    datedDays
      .map((d) => ({ loc: `${datedLoc(d)}${query}`, lastmod: closeOf(d) }))
      .reverse();

  // Newest first within a list, the lists one after another, so a reader of the
  // file still walks each list's archive in the order it had on its own.
  const dynamic: SitemapUrl[] = LIST_QUERIES.flatMap((query) => dated(query));

  // The Markdown variant of every day, for every list and both rankings. The
  // HTML keeps the three addresses per day it already had: adding the ranking
  // dimension to the pages too would put near-identical pages in front of
  // crawlers that the canonical tags would then tell them to ignore. Agents
  // asking for Markdown are the ones that want the ranking dimension.
  //
  // Each of these answers with `Link: <html>; rel="canonical"`, so a crawler
  // reading one is told which representation is authoritative.
  const markdown: SitemapUrl[] = DAY_VARIANTS.flatMap((variant) =>
    [`/${yestStr}`, ...datedDays]
      .map((d) => ({
        loc: markdownPathFor({ day: d.replace('/', ''), ...variant }),
        lastmod: d === `/${yestStr}` ? yestIso : closeOf(d),
      }))
      .reverse(),
  );

  return [...fixed, ...dynamic, ...markdown];
};
