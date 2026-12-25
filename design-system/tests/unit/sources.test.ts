import { describe, expect, it } from 'vitest';
import { sourcesOf } from '../../src/utils/sources';

describe('sources of each publisher list', () => {
  it('lists the French media by default', () => {
    const fr = sourcesOf(undefined);
    expect(fr.list).toBe('medias-francais');
    expect(fr.roster.map((r) => r.handle)).toContain('lemonde.fr');
    expect(fr.roster.map((r) => r.handle)).toContain('arretsurimages.net');
    expect(fr.roster).toHaveLength(42);
  });

  it('keeps the French media and Coop-médias lists disjoint', () => {
    const fr = sourcesOf('medias-francais').roster.map((r) => r.handle);
    const coop = new Set(sourcesOf('coop-medias').roster.map((r) => r.handle));
    expect(fr.filter((handle) => coop.has(handle))).toEqual([]);
    expect(fr).toEqual(expect.arrayContaining(['franceinfo.fr', 'leparisien.fr', 'factuel.afp.com']));
    expect(fr).not.toContain('reporterre.net');
    expect(fr).not.toContain('euronewsfr.bsky.social');
  });

  it('lists the Coop-médias members for coop-medias', () => {
    const coop = sourcesOf('coop-medias');
    expect(coop.list).toBe('coop-medias');
    expect(coop.roster).toHaveLength(42);
    expect(coop.roster.map((r) => r.handle)).toEqual(expect.arrayContaining(['reporterre.net', 'bonpote.com', 'blast-info.fr']));
    expect(coop.roster.map((r) => r.handle)).not.toContain('lemonde.fr');
  });

  it('carries no account Coop-médias does not reference as a sociétaire', () => {
    const coop = sourcesOf('coop-medias').roster.map((r) => r.handle);
    expect(coop).toContain('narvalmedia.bsky.social');
    for (const handle of [
      'contreattaque.bsky.social',
      'arretsurimages.net',
      'mr-mondialisation.bsky.social',
      'reflets.info',
      'lareleveetlapeste.bsky.social',
      'obsmultinationales.bsky.social',
      'urbania-fr.bsky.social',
    ]) {
      expect(coop).not.toContain(handle);
    }
  });

  it('lists the members of both lists for the combined roster, each account once', () => {
    const both = sourcesOf('fr-coop-medias');
    expect(both.list).toBe('medias-francais-et-coop-medias');
    const handles = both.roster.map((r) => r.handle);
    expect(handles).toEqual(expect.arrayContaining(['lemonde.fr', 'reporterre.net', 'blast-info.fr', 'lesjours.fr']));
    expect(new Set(handles).size).toBe(handles.length);
    const fr = sourcesOf('medias-francais').roster.map((r) => r.handle);
    const coop = sourcesOf('coop-medias').roster.map((r) => r.handle);
    expect(handles).toHaveLength(new Set([...fr, ...coop]).size);
    expect(both.origin).toBe('de comptes Bluesky de médias français et/ou référencés par');
    expect(both.originLink?.href).toBe('https://www.coop-medias.org/');
  });

  it('falls back to French media for an unknown list', () => {
    expect(sourcesOf('unknown').list).toBe('medias-francais');
  });

  it('sorts each roster by name, in French', () => {
    for (const list of ['fr', 'coop-medias', 'fr-coop-medias']) {
      const names = sourcesOf(list).roster.map((r) => r.displayName);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' })));
    }
  });

  it('gives every source a Bluesky avatar and a curated name', () => {
    for (const list of ['fr', 'coop-medias', 'fr-coop-medias']) {
      for (const row of sourcesOf(list).roster) {
        expect(row.avatar).toMatch(/^https:\/\/cdn\.bsky\.app\/img\/avatar\//);
        expect(row.displayName).not.toMatch(/\.bsky\.social$/);
      }
    }
  });

  it('describes where each roster comes from', () => {
    expect(sourcesOf('medias-francais').origin).toBe('des comptes Bluesky de médias français');
    expect(sourcesOf('coop-medias').origin).toBe('de comptes Bluesky de médias français référencés par');
    expect(sourcesOf('coop-medias').originLink).toEqual({
      href: 'https://www.coop-medias.org/',
      label: 'https://www.coop-medias.org/',
    });
    expect(sourcesOf('medias-francais').originLink).toBeUndefined();
  });
});

describe('a caller that has not been updated', () => {
  it('is still given the combined roster when it asks by the old name', () => {
    expect(sourcesOf('fr-coop-medias').roster).toEqual(sourcesOf('medias-francais-et-coop-medias').roster);
  });
});
