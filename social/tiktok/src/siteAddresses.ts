import {
  HIGHLIGHTS_PATH_PREFIX,
  PRODUCTION_ORIGIN,
  datedPath,
  htmlUrlFor as sharedHtmlUrlFor,
  localizeDate,
} from '@revue-de-presse/addresses/addresses';
import { publisherListFromKnownId } from '@revue-de-presse/addresses/publisher-lists';
import type { PublisherList } from './types.ts';

// Re-exported so callers keep one import for a day's addresses.
export { HIGHLIGHTS_PATH_PREFIX, datedPath, localizeDate };

export const SITE_ORIGIN = PRODUCTION_ORIGIN;

// A publisher names a list the way its own state file does; an address names
// it the way the site does.
export const htmlUrlFor = (variant: { day: string; list: PublisherList }): string =>
  sharedHtmlUrlFor({ day: variant.day, list: publisherListFromKnownId(variant.list) });
