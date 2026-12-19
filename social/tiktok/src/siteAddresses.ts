import type { PublisherList } from './types.ts';

export const SITE_ORIGIN = 'https://revue-de-presse.org';
export const HIGHLIGHTS_PATH_PREFIX = '/actualites-du-';

const setTimezone = (date: Date, timezone = Intl.DateTimeFormat().resolvedOptions().timeZone) =>
  new Date(date.toLocaleString('en-US', { timeZone: timezone }));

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

export const datedPath = (day: string): string =>
  `/${day}${HIGHLIGHTS_PATH_PREFIX}${localizeDate(day)}`;

const variantQuery = (list: PublisherList): string => (list === 'fr' ? '' : `?liste=${list}`);

export const htmlUrlFor = (variant: { day: string; list: PublisherList }): string =>
  `${SITE_ORIGIN}${datedPath(variant.day)}${variantQuery(variant.list)}`;
