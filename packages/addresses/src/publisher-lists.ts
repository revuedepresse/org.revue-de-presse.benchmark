// Publisher lists the API ranks into a daily top 10, selected on the site with
// ?liste=<id>. Each list starts on the first day its members were collected for
// a whole day, so the calendar never offers a day the list cannot have.

export type PublisherListId = 'fr' | 'coop-medias' | 'fr-coop-medias';

export type PublisherList = {
  id: PublisherListId;
  label: string;
  // The segment this list takes in a page's address, empty for the one the
  // site shows without being asked. The id is what the API speaks; this is
  // what a reader sees, so it is French like every other segment.
  slug: string;
  firstDay: [year: number, month: number, day: number];
};

export const PUBLISHER_LISTS: [PublisherList, ...PublisherList[]] = [
  { id: 'fr', label: 'Médias français', slug: '', firstDay: [2025, 3, 4] },
  { id: 'coop-medias', label: 'Coop-médias', slug: 'coop-medias', firstDay: [2025, 3, 4] },
  // Members of either list, each post counted once.
  {
    id: 'fr-coop-medias',
    label: 'Médias français + Coop-médias',
    slug: 'medias-francais-et-coop-medias',
    firstDay: [2025, 3, 4],
  },
];

// The ids alone, derived rather than restated, for the callers that only need
// to recognise one: the sitemap builder's ?liste= queries and the proxy's
// validation of ?list= (server/api/highlights.get.ts).
export const PUBLISHER_LIST_IDS: PublisherListId[] = PUBLISHER_LISTS.map((list) => list.id);

// Recognises a list id without coercing it, for the callers that must reject
// an unknown one rather than fall back to the French media (the API proxy
// answers 400). `publisherListFromQuery` below is the coercing counterpart.
export function isPublisherListId(value: unknown): value is PublisherListId {
  return typeof value === 'string' && (PUBLISHER_LIST_IDS as string[]).includes(value);
}

export function slugForList(id: PublisherListId): string {
  return PUBLISHER_LISTS.find((list) => list.id === id)?.slug ?? '';
}

// The list a path segment names, or undefined. Strict on purpose: the empty
// string is the default list's absence from an address, not a way to spell it,
// and an id is not a slug. A caller that accepted either would let one reading
// have two addresses.
export function listFromSlug(slug: string): PublisherListId | undefined {
  if (slug === '') return undefined;
  return PUBLISHER_LISTS.find((list) => list.slug === slug)?.id;
}

// The home page and the live view are still addressed by query, and the feeds
// point at them. They name a list by its slug, as the paths do, so the site
// has one public vocabulary; the id keeps working because links spelling it
// are already published. Anything else falls back to the French media, as it
// always has.
export function publisherListFromQuery(value: unknown): PublisherListId {
  if (isPublisherListId(value)) return value;
  if (typeof value === 'string') {
    const bySlug = listFromSlug(value);
    if (bySlug !== undefined) return bySlug;
  }
  return PUBLISHER_LISTS[0].id;
}

export function firstDayOf(id: PublisherListId): Date {
  const list = PUBLISHER_LISTS.find((l) => l.id === id) ?? PUBLISHER_LISTS[0];
  const [y, m, d] = list.firstDay;
  return new Date(y, m - 1, d);
}

// The given day, or the list's first day when the list had not started yet.
export function withinList(date: Date, id: PublisherListId): Date {
  const first = firstDayOf(id);
  return date.getTime() < first.getTime() ? first : date;
}

