import type { PublisherList } from '../types.ts';

/**
 * The page a video is captured from.
 *
 * The site selects a list with `?liste=` (its own spelling, not the API's
 * `list=`), and ranks the French media when no list is named — so that one
 * keeps the bare address it has always had.
 */
export function captureUrlFor(baseUrl: string, date: string, list: PublisherList = 'fr'): string {
  const base = `${baseUrl.replace(/\/$/, '')}/${date}`;

  return list === 'fr' ? base : `${base}?liste=${list}`;
}
