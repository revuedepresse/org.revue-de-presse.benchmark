import { htmlPathFor } from '@revue-de-presse/addresses/addresses';
import type { PublisherList } from '../types.ts';

// The address the site publishes for this reading, built by the site's own
// address module rather than rebuilt here: a capture that constructs its own
// URL is reimplementing the routing it is pointed at, and drifts the moment
// that routing changes.
export function captureUrlFor(baseUrl: string, date: string, list: PublisherList = 'fr'): string {
  return `${baseUrl.replace(/\/$/, '')}${htmlPathFor({ day: date, list })}`;
}
