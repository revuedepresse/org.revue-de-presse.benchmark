// Rankings the API serves, selected on the site with ?classement=<value>:
// "premiere-mesure" ranks posts on their first measurement, "fin-de-journee"
// on their counts at the end of the day. Without it, the API's configured
// default applies.

// Every ranking the API serves, as the API spells them. The one declaration:
// the type is derived from it, and the proxy validates ?ranking= against it
// (server/api/highlights.get.ts) rather than restating the values.
export const RANKINGS = ['first-sighting', 'end-of-day'] as const;

export type Ranking = (typeof RANKINGS)[number];

// Recognises a ranking without coercing it, for the callers that must reject
// an unknown one rather than fall back to a default (the API proxy answers
// 400). `rankingFromQuery` below is the coercing counterpart, for the site's
// own ?classement= values.
export function isRanking(value: unknown): value is Ranking {
  return typeof value === 'string' && (RANKINGS as readonly string[]).includes(value);
}

const BY_QUERY_VALUE: Record<string, Ranking> = {
  'premiere-mesure': 'first-sighting',
  'fin-de-journee': 'end-of-day',
};

// The ranking the API applies without being asked. It is configurable, and
// the address vocabulary has to follow it: the default is the ranking spelled
// by its absence, so a vocabulary built from a different default would make
// the bare address and the one naming the other ranking serve the same
// content under two self-referencing canonicals, and would leave the
// genuinely distinct reading with no address at all.
export function resolveDefaultRanking(value: string | undefined): Ranking {
  return isRanking(value) ? value : 'end-of-day';
}

// Read the same way SITE_ORIGIN is (see utils/addresses.ts): from the
// environment, inlined for the browser by nuxt.config.ts, so the server and
// the client build the same addresses.
export const DEFAULT_RANKING: Ranking = resolveDefaultRanking(
  process.env.NUXT_PUBLIC_DEFAULT_RANKING,
);



export function rankingFromQuery(value: unknown): Ranking | undefined {
  return typeof value === 'string' ? BY_QUERY_VALUE[value] : undefined;
}

export type RankingChoice = { id: 'fin-de-journee' | 'premiere-mesure'; label: string };

// Options of the ranking picker, keyed by their ?classement= value.
export const RANKING_CHOICES: [RankingChoice, ...RankingChoice[]] = [
  { id: 'fin-de-journee', label: 'Fin de journée' },
  { id: 'premiere-mesure', label: 'Première mesure' },
];

// Recognises a picker id, and narrows to it. `rankingFromQuery` answers a
// different question — which ranking the API should serve — and returning a
// value rather than a predicate, it cannot narrow its argument.
export function isRankingChoiceId(value: unknown): value is RankingChoice['id'] {
  return RANKING_CHOICES.some((choice) => choice.id === value);
}

// The option to show as selected: the one in the address, or else the one the
// API applies by default (NUXT_PUBLIC_DEFAULT_RANKING, end of day if unset or
// unknown).
export function selectedRankingChoice(queryValue: unknown, defaultRanking: string = DEFAULT_RANKING): RankingChoice['id'] {
  if (isRankingChoiceId(queryValue)) return queryValue;
  return defaultRanking === 'first-sighting' ? 'premiere-mesure' : 'fin-de-journee';
}

// Ranking to ask the API for: none when the address asks for the default one,
// so that the default view of a day has a single request (and cache key)
// whether or not ?classement= spells it out.
export function requestedRanking(queryValue: unknown, defaultRanking: string = DEFAULT_RANKING): Ranking | undefined {
  const ranking = rankingFromQuery(queryValue);
  return ranking === defaultRanking ? undefined : ranking;
}

// The segments a path may name for a ranking. Both are listed, the default
// included, because the parser has to recognise the default's slug in order
// to refuse it: an address spelling the default would be a second address for
// a reading that already has one, and it answers 404 rather than rendering.
// The enumeration also lets legacyVariantFromQuery normalise ?classement= to
// nothing when it names the default.
export const RANKING_SLUGS: readonly RankingChoice['id'][] = RANKING_CHOICES.map(
  (choice) => choice.id,
);

export function rankingFromSlug(slug: string): RankingChoice['id'] | undefined {
  return RANKING_SLUGS.find((id) => id === slug);
}

// The site's own slug for a ranking, which is what an address would spell.
// The one it returns for the configured default is the one no address may
// carry, because the default is spelled by absence.
export function defaultRankingSlug(ranking: Ranking): RankingChoice['id'] {
  return ranking === 'first-sighting' ? 'premiere-mesure' : 'fin-de-journee';
}
