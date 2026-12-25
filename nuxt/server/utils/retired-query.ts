// The query parameters that used to name a reading, and what a redirect does
// with the rest of the query. Shared by every gate that retires them, so the
// dated addresses and the sources page cannot disagree about which two are
// retired or about what travels with a visitor through the redirect.

// The retired parameters. Their presence alone is reason to redirect, even
// when they name the default and the path is otherwise right: left in place
// they are a second address for a reading that already has one. Any other
// parameter is left untouched — stripping what a visitor's referrer added is
// no gate's business.
export const RETIRED_PARAMS = ['liste', 'classement'] as const;

export const carriesRetiredParam = (query: Record<string, unknown>): boolean =>
  RETIRED_PARAMS.some((name) => query[name] !== undefined);

// What a visitor's referrer added — utm_*, gclid and the like — travels with
// them. A redirect that dropped it would lose the attribution on every legacy
// inbound link, and those are exactly the addresses external traffic arrives
// on. Only the two retired parameters are removed, because the path now says
// what they said.
export const survivingQuery = (query: Record<string, unknown>): string => {
  const kept = Object.entries(query).filter(
    ([name, value]) =>
      !(RETIRED_PARAMS as readonly string[]).includes(name) && value !== undefined,
  );
  const params = new URLSearchParams();
  for (const [name, value] of kept) {
    for (const one of Array.isArray(value) ? value : [value]) params.append(name, String(one));
  }
  const spelled = params.toString();
  if (spelled !== '') return `?${spelled}`;

  // A redirect target that names no query has the request's own appended to
  // it before it is served. An empty query is still a query.
  return Object.keys(query).length > 0 ? '?' : '';
};
