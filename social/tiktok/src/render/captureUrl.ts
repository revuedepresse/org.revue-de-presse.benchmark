import { htmlPathFor } from '@revue-de-presse/addresses/addresses';
import { publisherListFromKnownId } from '@revue-de-presse/addresses/publisher-lists';
import type { PublisherList } from '../types.ts';

// The address the site publishes for this reading, from the site's own module.
export function captureUrlFor(baseUrl: string, date: string, list: PublisherList = 'fr'): string {
  return `${baseUrl.replace(/\/$/, '')}${htmlPathFor({ day: date, list: publisherListFromKnownId(list) })}`;
}
