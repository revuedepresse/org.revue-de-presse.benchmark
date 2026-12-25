import type { PublisherListId } from '@revue-de-presse/addresses/publisher-lists';

export type { Highlight } from '@revue-de-presse/social-shared/revueDePresseClient';

// The lists this publisher posts to: the two the API ranks separately. The
// combined reading is a reading of the site, not a daily publication — and
// narrowing the site's own vocabulary rather than restating it is what keeps
// a slug this publisher cannot handle from type-checking.
export type PublisherList = Extract<PublisherListId, 'fr' | 'coop-medias'>;
