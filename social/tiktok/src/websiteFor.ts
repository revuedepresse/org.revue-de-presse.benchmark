/**
 * The outlet's own website, derived from the Bluesky handle it posts under.
 *
 * Bluesky handles are domains the account has proved it controls, so an
 * outlet posting as `mediapart.fr` is telling us its site. Two cases are
 * not: a handle Bluesky hosts (`*.bsky.social`) names Bluesky rather than
 * the account holder, and a desk posting under a subdomain
 * (`factuel.afp.com`) is part of a larger outlet.
 */

// Hosts that lend handles rather than belonging to the account holder.
const LENT_HOSTS = ['bsky.social'];

// Suffixes written in two labels, where the registrable domain is three.
// Not exhaustive by design: it covers what this data carries, and anything
// missing degrades to a slightly longer domain, never to a wrong one.
const TWO_PART_SUFFIXES = ['co.uk', 'com.au', 'co.nz', 'com.br', 'co.jp'];

export function websiteFor(handle: string): string | null {
  const host = handle.trim().toLowerCase().replace(/^www\./, '');
  const labels = host.split('.');
  if (labels.length < 2 || labels.some((label) => label === '')) {
    return null;
  }

  if (LENT_HOSTS.some((lent) => host === lent || host.endsWith(`.${lent}`))) {
    return null;
  }

  const lastTwo = labels.slice(-2).join('.');
  const take = TWO_PART_SUFFIXES.includes(lastTwo) ? 3 : 2;

  return labels.length <= take ? host : labels.slice(-take).join('.');
}
