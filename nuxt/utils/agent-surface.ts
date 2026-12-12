// Every link relation this site emits, declared once, each with the reason it
// is the right one — and, for the two the specification recommends and we do
// not emit, the reason it is not.
//
// The agent-readiness specification we follow is not self-consistent on this
// point. Its link-headers page lists `rel="sitemap"` and `rel="security"` in
// its table of relations to use, and in the same page's "Common mistakes"
// section says: "Inventing a custom `rel`. Crawlers ignore it. Use
// IANA-registered relations only." Neither `sitemap` nor `security` is in the
// IANA Link Relations Registry. We follow the rule, not the table.
//
// So "consistent" here cannot mean "consistent with the specification". It
// means consistent with this file, which utils/agent-surface.spec.ts enforces
// against the vendored registry.

import { isRegisteredLinkRelation } from './iana-link-relations';

export type LinkRelation = {
  rel: string;
  // Why this relation, in a line. Read by a person, not by code.
  reason: string;
  // Relations with no registered equivalent, emitted anyway. The registry test
  // allows exactly these and no others.
  unregisteredException?: string;
};

export const LLMS_TXT_PATH = '/llms.txt';

export const LLMS_TXT_TITLE = 'Site index for LLMs';

// The relations the site emits.
export const EMITTED_LINK_RELATIONS: LinkRelation[] = [
  {
    rel: 'alternate',
    reason:
      "An alternative representation of the same content. Carries the Markdown variant of a dated page, and the three RSS feeds, which predate it.",
  },
  {
    rel: 'canonical',
    reason:
      "Names the authoritative address. On a dated page, itself with default-valued parameters normalised away; on a Markdown response, the HTML page of the same list and ranking. This is what makes the Markdown variants safe to advertise in the sitemap.",
  },
  {
    rel: 'describedby',
    reason:
      "A machine-readable description of the resource: llms.txt. The specification's own wording and example.",
  },
  { rel: 'icon', reason: 'Favicons, in SVG and PNG.' },
  { rel: 'manifest', reason: 'The web app manifest, for installation.' },
  { rel: 'preload', reason: 'The two self-hosted fonts, Signika and Roboto.' },
  {
    rel: 'apple-touch-icon',
    reason: "Apple's home-screen icon.",
    unregisteredException:
      'No registered relation expresses it; `icon` does not carry the platform meaning. Universally supported de facto, and the specification itself allows that context can justify an exception.',
  },
  {
    rel: 'noopener',
    reason: 'Outbound links in the design system, on every external anchor.',
  },
  {
    rel: 'noreferrer',
    reason: 'Outbound links in the design system, on every external anchor.',
  },
  {
    rel: 'nofollow',
    reason: 'Outbound links in the design system, on every external anchor.',
  },
];

// Relations the specification recommends that this site deliberately does not
// emit. Kept here so that the decision is a recorded one: someone who wants to
// add `rel="sitemap"` on the specification's advice has to delete a reason
// first, rather than quietly contradict the registry test.
export const REJECTED_LINK_RELATIONS: { rel: string; reason: string }[] = [
  {
    rel: 'sitemap',
    reason:
      "Recommended by the specification's link-headers table, absent from the IANA registry. robots.txt already carries the `Sitemap:` directive, which is what crawlers actually read.",
  },
  {
    rel: 'security',
    reason:
      'Recommended by the same table, also absent from the registry. The site publishes no security.txt, so there is nothing to point at either way.',
  },
];

export const emittedRelations = (): string[] => EMITTED_LINK_RELATIONS.map((r) => r.rel);

// A relation is allowed when the registry has it, or when this file records an
// explicit exception for it.
export const relationIsAllowed = (rel: string): boolean => {
  const declared = EMITTED_LINK_RELATIONS.find((r) => r.rel === rel);
  if (!declared) return false;
  return isRegisteredLinkRelation(rel) || declared.unregisteredException !== undefined;
};
