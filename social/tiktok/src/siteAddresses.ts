import {
  HIGHLIGHTS_PATH_PREFIX,
  PRODUCTION_ORIGIN,
  datedPath,
  htmlUrlFor as sharedHtmlUrlFor,
  localizeDate,
} from '@revue-de-presse/addresses/addresses';
import type { PublisherList } from './types.ts';

// Re-exported so callers keep one import for a day's addresses.
export { HIGHLIGHTS_PATH_PREFIX, datedPath, localizeDate };

export const SITE_ORIGIN = PRODUCTION_ORIGIN;

// PublisherList is a subset of the site's lists, so this is already a DayVariant.
export const htmlUrlFor = (variant: { day: string; list: PublisherList }): string =>
  sharedHtmlUrlFor({ day: variant.day, list: variant.list });
