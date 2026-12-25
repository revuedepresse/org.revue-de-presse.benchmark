import {
  HIGHLIGHTS_PATH_PREFIX,
  PRODUCTION_ORIGIN,
  datedPath,
  htmlUrlFor as sharedHtmlUrlFor,
  localizeDate,
} from '@revue-de-presse/addresses/addresses';
import type { PublisherList } from './types.ts';

// Re-exported so callers keep one import for a day's addresses; the
// definitions live with the site's routing, which is the only thing entitled
// to decide them.
export { HIGHLIGHTS_PATH_PREFIX, datedPath, localizeDate };

export const SITE_ORIGIN = PRODUCTION_ORIGIN;

// PublisherList is the subset of the site's lists this app publishes to, so a
// variant built here is already a DayVariant.
export const htmlUrlFor = (variant: { day: string; list: PublisherList }): string =>
  sharedHtmlUrlFor({ day: variant.day, list: variant.list });
