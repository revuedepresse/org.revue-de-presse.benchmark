// Publisher lists the API ranks into a daily top 10, selected on the site with
// ?liste=<id>. Each list starts on the first day its members were collected for
// a whole day, so the calendar never offers a day the list cannot have.

export type PublisherListId = 'fr' | 'coop-medias' | 'fr-coop-medias';

export type PublisherList = {
  id: PublisherListId;
  label: string;
  // The segment this list takes in an address, empty for the default. This is
  // what a reader sees.
  slug: string;
  // How the API is asked for this list: opaque and stable, so a change of
  // label, membership or underlying Bluesky lists does not move it. Minted by
  // the API, restated here because it is the contract between the two.
  uid: string;
  firstDay: [year: number, month: number, day: number];
};

export const PUBLISHER_LISTS: [PublisherList, ...PublisherList[]] = [
  {
    id: 'fr',
    label: 'Médias français',
    slug: '',
    uid: 'dbde0e4b-0635-44a6-a7ed-9968b32beb42',
    firstDay: [2025, 3, 4],
  },
  {
    id: 'coop-medias',
    label: 'Coop-médias',
    slug: 'coop-medias',
    uid: 'fa641b2b-b947-44af-9c81-cc6048fcd841',
    firstDay: [2025, 3, 4],
  },
  // Members of either list, each post counted once.
  {
    id: 'fr-coop-medias',
    label: 'Médias français + Coop-médias',
    slug: 'medias-francais-et-coop-medias',
    uid: '143e7a63-8872-4c0d-8482-bdd1f6c60d45',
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

// How the API is asked for a list. Not the slug, which is a reader's word for
// it, and not the id, which the API still accepts but which names a scheme
// rather than a reading.
export function uidForList(id: PublisherListId): string {
  const list = PUBLISHER_LISTS.find((candidate) => candidate.id === id);
  if (!list) throw new Error(`No publisher list is declared for "${id}".`);

  return list.uid;
}

export function slugForList(id: PublisherListId): string {
  return PUBLISHER_LISTS.find((list) => list.id === id)?.slug ?? '';
}

// The list a path segment names, or undefined. Strict: the empty string is
// the default's absence from an address, not a way to spell it, and an id is
// not a slug.
export function listFromSlug(slug: string): PublisherListId | undefined {
  if (slug === '') return undefined;
  return PUBLISHER_LISTS.find((list) => list.slug === slug)?.id;
}

// For the two addresses still named by query. Accepts a slug, as the paths
// spell it, or an id, which published links still carry; anything else falls
// back to the French media.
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

