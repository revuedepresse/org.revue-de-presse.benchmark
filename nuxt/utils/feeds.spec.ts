import { describe, it, expect } from 'vitest';
import { FEED_ORIGIN, FEED_SOURCES, feedLink, feedSourceByPath } from './feeds';
import { PUBLISHER_LISTS, type PublisherListId } from './publisher-lists';

describe('FEED_SOURCES', () => {
  it('publishes one feed per publisher list, in the order the site offers them', () => {
    expect(FEED_SOURCES.map((source) => source.list)).toEqual(
      PUBLISHER_LISTS.map((list) => list.id),
    );
  });

  it('gives each feed its own path', () => {
    const paths = FEED_SOURCES.map((source) => source.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) {
      expect(path).toMatch(/^\/[a-z0-9-]+\.xml$/);
    }
  });

  // A feed reader shows the channel title and description as the name of the
  // subscription, and /feed.xml has been subscribed to under these for years.
  it('leaves the French media feed exactly where and what it was', () => {
    const [fr] = FEED_SOURCES;
    expect(fr.path).toBe('/feed.xml');
    expect(fr.list).toBe('presse-francaise');
    expect(fr.title).toBe('Revue de presse');
    expect(fr.description).toBe(
      'Retrouver chaque jour 10 publications médias ayant été parmi les plus relayées la veille.',
    );
  });

  it('names its list in every other feed, title and description alike', () => {
    for (const source of FEED_SOURCES.slice(1)) {
      const label = PUBLISHER_LISTS.find((list) => list.id === source.list)!.label;
      expect(source.title).toBe(`Revue de presse — ${label}`);
      expect(source.description.length).toBeGreaterThan(0);
      expect(source.description).not.toBe(FEED_SOURCES[0]?.description);
    }
  });
});

describe('feedLink', () => {
  it('points the French media feed at the home page, and each other at its list', () => {
    const [fr] = FEED_SOURCES;
    expect(feedLink(fr)).toBe(FEED_ORIGIN);

    // Looked up by list rather than by position, so a reordering of the feeds
    // does not quietly change which one each address is asserted against.
    const addresses: Array<[PublisherListId, string]> = [
      ['medias-societaires-coop-medias', `${FEED_ORIGIN}/?liste=medias-societaires-coop-medias`],
      ['presse-francaise-et-medias-societaires-coop-medias', `${FEED_ORIGIN}/?liste=presse-francaise-et-medias-societaires-coop-medias`],
    ];
    for (const [list, address] of addresses) {
      const source = FEED_SOURCES.find((candidate) => candidate.list === list);
      expect(source, `no feed declared for ${list}`).toBeDefined();
      if (!source) continue;
      expect(feedLink(source)).toBe(address);
    }
  });
});

describe('feedSourceByPath', () => {
  it('finds the feed a request is for', () => {
    expect(feedSourceByPath('/feed-coop-medias.xml')?.list).toBe('medias-societaires-coop-medias');
  });

  it('answers nothing for a path that is not a feed, so the plugin stays out of it', () => {
    expect(feedSourceByPath('/sitemap.xml')).toBeUndefined();
    expect(feedSourceByPath(undefined)).toBeUndefined();
  });
});
