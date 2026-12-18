import { describe, expect, it } from 'vitest';
import { highlights20260501 } from './fixtures/highlights-2026-05-01.ts';
import { buildCaption } from '../src/caption.ts';

describe('buildCaption', () => {
  const caption = buildCaption(highlights20260501, '2026-05-01');

  it('opens on the day it covers, written out in French', () => {
    expect(caption).toMatch(/^Top 3 des publications .* le vendredi 1er mai 2026\./);
  });

  it('lists deduplicated source display names separated by interpunct', () => {
    expect(caption).toContain('Le Monde · Mediapart · France Culture');
    expect(caption.match(/Le Monde/g)?.length).toBe(1);
    expect(caption).toContain('#LeMonde');
  });

  it('includes the website and Play Store URLs without https://', () => {
    expect(caption).toContain('🔗 revue-de-presse.org');
    expect(caption).toContain('📱 play.google.com/store/apps/details?id=org.revue_2_presse');
    expect(caption).not.toContain('https://');
  });

  it('lists derived source hashtags before static ones', () => {
    expect(caption).toMatch(/#LeMonde[\s\S]*#RevueDePresse/);
  });

  it('includes every static hashtag', () => {
    for (const tag of ['#RevueDePresse', '#Médias', '#Bluesky', '#Actu', '#Presse', '#Journalisme']) {
      expect(caption).toContain(tag);
    }
  });

  it('stays within TikTok caption hard cap (2200 chars)', () => {
    expect(caption.length).toBeLessThanOrEqual(2200);
  });

  it('emits no more than 30 hashtags', () => {
    const tags = caption.match(/#[\p{L}\p{N}_]+/gu) ?? [];
    expect(tags.length).toBeLessThanOrEqual(30);
  });

  it('all hashtags match the allowed regex', () => {
    const tags = caption.match(/#\S+/g) ?? [];
    for (const t of tags) expect(t).toMatch(/^#[\p{L}\p{N}_]+$/u);
  });

  it('throws if the highlights array is empty', () => {
    expect(() => buildCaption([], '2026-05-01')).toThrow();
  });
});

describe('buildCaption — the lead line each list gets', () => {
  // The wording mirrors what the same day's post says on Bluesky, so a reader
  // meeting both sees one voice rather than two.
  it('names the press for the French media list', () => {
    const caption = buildCaption(highlights20260501, '2026-05-01', 'fr');

    expect(caption).toMatch(
      /^Top 3 des publications de presse parmi les plus relayées sur Bluesky le vendredi 1er mai 2026\b/,
    );
  });

  it('names Coop-médias for the Coop-médias list', () => {
    const caption = buildCaption(highlights20260501, '2026-05-01', 'coop-medias');

    expect(caption).toMatch(
      /^Top 3 des publications des médias de Coop-médias parmi les plus relayées sur Bluesky le vendredi 1er mai 2026\b/,
    );
  });

  it('treats the French media list as the default', () => {
    expect(buildCaption(highlights20260501, '2026-05-01')).toBe(
      buildCaption(highlights20260501, '2026-05-01', 'fr'),
    );
  });

  it('writes an ordinary day without the ordinal suffix', () => {
    const caption = buildCaption(highlights20260501, '2026-05-14', 'fr');

    expect(caption).toContain('le jeudi 14 mai 2026');
  });
});

describe('buildCaption — naming the outlets', () => {
  const accounts = {
    'lemonde.fr': { username: 'lemonde', verified: true },
    'mediapart.fr': { username: 'mediapart', verified: false },
  };

  it('tags an outlet whose account was confirmed', () => {
    const caption = buildCaption(highlights20260501, '2026-05-01', 'fr', accounts);

    expect(caption).toContain('@lemonde');
  });

  it('writes an unconfirmed outlet by name rather than tagging it', () => {
    const caption = buildCaption(highlights20260501, '2026-05-01', 'fr', accounts);

    expect(caption).toContain('Mediapart');
    expect(caption).not.toContain('@mediapart');
  });
});
