// Pure TS — no Vue/Nuxt deps — so nuxt.config.ts can import this directly.
// Mirrors legacy/mixins/date.ts, legacy/mixins/api.ts (HIGHLIGHTS_PATH_PREFIX,
// localizeDate), and legacy/nuxt.config.ts lines 72-107 (days()).
//
// Timezone note: localizeDate uses the runtime's resolved timezone. On Netlify
// (UTC) the human-readable suffix renders in UTC, matching legacy build-time
// behaviour. Pin it in utils/dates.ts if drift is observed in production.

import { PUBLISHER_LISTS, PUBLISHER_LIST_IDS } from '../utils/publisher-lists';
import { formatYmd, now, setTimezone, yesterday } from '../utils/dates';
import { RANKING_CHOICES, type RankingChoice } from '../utils/rankings';
import {
  HIGHLIGHTS_PATH_PREFIX,
  htmlPathFor,
  localizeDate,
  variantPath,
} from '../utils/addresses';

// Re-exported so that this module's callers keep addressing day arithmetic and
// day addresses through the module they already import.
export { formatYmd, now, setTimezone, yesterday };
export { HIGHLIGHTS_PATH_PREFIX, localizeDate };

// Every page can be read through another publisher list, named by a segment on
// the end of its address: the day is the same, the top 10 is not, so each is an
// address of its own. The French media carry no segment — they are what the
// site shows without one — so the segments below are the other lists', and ''
// stands for the French media wherever the three are walked together.
export const LIST_SEGMENTS: string[] = [
  '',
  ...PUBLISHER_LISTS.filter((list) => list.id !== 'fr').map((list) => `/${list.slug}`),
];

// The sources page keeps naming its list in a query. It is not a dated
// address: there is one sources page per list and no route beneath /sources,
// so a segment there is a 404, and the three readings share one title and one
// description, which is what would have to change before they were worth
// three paths. The list is named by slug, as everywhere else.
export const SOURCES_QUERIES: string[] = [
  '',
  ...PUBLISHER_LISTS.filter((list) => list.id !== 'fr').map((list) => `?liste=${list.slug}`),
];

// Every reading of a day that is an address of its own: each list at each
// ranking. Both dimensions spell their default by absence, so the six readings
// start with the empty one — the French media at the ranking the API applies
// unasked — and no address writes out a default it already means.
export const DAY_VARIANTS: { list: (typeof PUBLISHER_LIST_IDS)[number]; ranking: RankingChoice['id'] }[] =
  PUBLISHER_LIST_IDS.flatMap((list) => RANKING_CHOICES.map((choice) => ({ list, ranking: choice.id })));

export const DAY_VARIANT_SEGMENTS: string[] = DAY_VARIANTS.map((variant) =>
  variantPath({ day: '1970-01-01', ...variant }),
);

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

export const buildLegacySitemapUrls = (): SitemapUrl[] => {
  const yest = yesterday();
  const yestStr = formatYmd(yest);
  const yestIso = yest.toISOString();
  const sourcesLastmod = new Date('2025-03-08').toISOString();

  // The sources, once per list: they read no ranking. The home page is not
  // here — it names the dated page it is showing as its canonical, and this
  // file lists only addresses that stand for themselves.
  const perList: SitemapUrl[] = SOURCES_QUERIES.map((query) => ({
    loc: `/sources${query}`,
    lastmod: sourcesLastmod,
  }));

  // Yesterday's top 10, once per list and ranking, as the archive days are.
  const yesterdayPages: SitemapUrl[] = DAY_VARIANTS.map((variant) => ({
    loc: htmlPathFor({ day: yestStr, ...variant }),
    lastmod: yestIso,
  }));

  const fixed: SitemapUrl[] = [
    ...yesterdayPages,
    ...perList,
    { loc: '/mentions-legales', lastmod: new Date('2026-05-27').toISOString() },
    { loc: '/conditions-utilisation', lastmod: new Date('2026-05-27').toISOString() },
    { loc: '/nous-contacter',   lastmod: new Date('2023-03-02').toISOString() },
    { loc: '/nous-soutenir',    lastmod: new Date('2023-03-07').toISOString() },
    { loc: '/accessibilite',    lastmod: new Date('2026-12-18').toISOString() },
    { loc: '/plan-du-site',     lastmod: new Date('2026-12-19').toISOString() },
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

  const dated = (variant: (typeof DAY_VARIANTS)[number]): SitemapUrl[] =>
    datedDays
      .map((d) => ({ loc: htmlPathFor({ day: d.replace('/', ''), ...variant }), lastmod: closeOf(d) }))
      .reverse();

  // Newest first within a reading, the readings one after another, so a reader
  // of the file still walks each archive in the order it had on its own.
  const dynamic: SitemapUrl[] = DAY_VARIANTS.flatMap((variant) => dated(variant));

  return [...fixed, ...dynamic];
};
