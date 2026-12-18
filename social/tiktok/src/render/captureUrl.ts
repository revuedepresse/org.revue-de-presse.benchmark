import type { PublisherList } from '../types.ts';

export function captureUrlFor(baseUrl: string, date: string, list: PublisherList = 'fr'): string {
  const base = `${baseUrl.replace(/\/$/, '')}/${date}`;

  return list === 'fr' ? base : `${base}?liste=${list}`;
}
