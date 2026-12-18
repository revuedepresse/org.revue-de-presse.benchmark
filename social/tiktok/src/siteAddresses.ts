/**
 * The addresses revue-de-presse.org publishes for a day, ported here so this
 * publisher can be built and released on its own.
 *
 * The site's `nuxt/utils/addresses.ts` remains the source of truth. This is a
 * copy, and a copy can drift — so `test/siteAddresses.conformance.spec.ts`
 * compares the two whenever the site's tree is present, and says so when it
 * is not. Change the site's version and that test fails here.
 */
import type { PublisherList } from './types.ts';

export const SITE_ORIGIN = 'https://revue-de-presse.org';
export const HIGHLIGHTS_PATH_PREFIX = '/actualites-du-';

// Reads the date in the running machine's zone, as the site does. The CLI
// pins TZ=Europe/Paris, which is the zone the site is written for.
const setTimezone = (date: Date, timezone = Intl.DateTimeFormat().resolvedOptions().timeZone) =>
  new Date(date.toLocaleString('en-US', { timeZone: timezone }));

/** "2026-12-11" -> "jeudi-11-decembre-2026", as the site has always written it. */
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

/** "/2026-12-11/actualites-du-jeudi-11-decembre-2026" — no query, no origin. */
export const datedPath = (day: string): string =>
  `/${day}${HIGHLIGHTS_PATH_PREFIX}${localizeDate(day)}`;

// The French media need no ?liste=: the API ranks them without being asked.
const variantQuery = (list: PublisherList): string => (list === 'fr' ? '' : `?liste=${list}`);

export const htmlUrlFor = (variant: { day: string; list: PublisherList }): string =>
  `${SITE_ORIGIN}${datedPath(variant.day)}${variantQuery(variant.list)}`;
