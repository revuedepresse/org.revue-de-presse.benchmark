// Guards the decision recorded in utils/agent-surface.ts: every link relation
// the site emits is in the IANA registry, or carries an explicit exception.
//
// This is the test that keeps us on the registry's side of the specification's
// own contradiction — it recommends `rel="sitemap"` while also saying to use
// registered relations only. Adding `rel="sitemap"` on that advice fails here.

import { describe, expect, it } from 'vitest';
import {
  EMITTED_LINK_RELATIONS,
  REJECTED_LINK_RELATIONS,
  emittedRelations,
  relationIsAllowed,
} from './agent-surface';
import { IANA_LINK_RELATIONS, isRegisteredLinkRelation } from './iana-link-relations';

describe('emitted link relations', () => {
  it('is registered, or declares why it is not', () => {
    for (const relation of EMITTED_LINK_RELATIONS) {
      const registered = isRegisteredLinkRelation(relation.rel);
      if (!registered) {
        expect(
          relation.unregisteredException,
          `${relation.rel} is not in the IANA registry and declares no exception`,
        ).toBeTruthy();
      }
      expect(relationIsAllowed(relation.rel)).toBe(true);
    }
  });

  it('declares a reason for every relation', () => {
    for (const relation of EMITTED_LINK_RELATIONS) {
      expect(relation.reason.length, `${relation.rel} has no reason`).toBeGreaterThan(10);
    }
  });

  it('allows exactly one unregistered exception, apple-touch-icon', () => {
    const exceptions = EMITTED_LINK_RELATIONS.filter(
      (r) => r.unregisteredException !== undefined,
    ).map((r) => r.rel);
    expect(exceptions).toEqual(['apple-touch-icon']);
  });

  it('carries the relations the Markdown surface needs', () => {
    for (const rel of ['alternate', 'canonical', 'describedby']) {
      expect(emittedRelations()).toContain(rel);
      expect(isRegisteredLinkRelation(rel)).toBe(true);
    }
  });

  it('does not emit a relation it has rejected', () => {
    for (const rejected of REJECTED_LINK_RELATIONS) {
      expect(emittedRelations()).not.toContain(rejected.rel);
      expect(relationIsAllowed(rejected.rel)).toBe(false);
    }
  });

  it('rejects the two the specification recommends but the registry lacks', () => {
    expect(REJECTED_LINK_RELATIONS.map((r) => r.rel)).toEqual(['sitemap', 'security']);
    expect(isRegisteredLinkRelation('sitemap')).toBe(false);
    expect(isRegisteredLinkRelation('security')).toBe(false);
  });
});

describe('vendored IANA registry', () => {
  it('holds the registry, not a handful of names', () => {
    expect(IANA_LINK_RELATIONS.length).toBeGreaterThan(100);
  });

  it('is sorted and free of duplicates, so a refresh produces a readable diff', () => {
    const sorted = [...IANA_LINK_RELATIONS].sort();
    expect(IANA_LINK_RELATIONS).toEqual(sorted);
    expect(new Set(IANA_LINK_RELATIONS).size).toBe(IANA_LINK_RELATIONS.length);
  });
});
