import { describe, expect, it } from 'vitest';
import { MAX_DAYS_SINCE_LAST_POST, TIKTOK_ACCOUNTS, mentionFor } from '../src/tiktokMentions.ts';

describe('mentionFor', () => {
  it('mentions an outlet whose TikTok account was confirmed', () => {
    const account = { username: 'example', verified: true, lastPostedOn: '2026-12-17' };

    expect(mentionFor('example.test', { 'example.test': account }, new Date('2026-12-18T12:00:00Z')))
      .toBe('@example');
  });

  it('refuses to mention an account nobody has confirmed', () => {
    // An @mention aimed at an unconfirmed username tags whoever holds it —
    // a stranger, or nobody. Silence is the only safe default.
    expect(mentionFor('example.test', { 'example.test': { username: 'example', verified: false } }))
      .toBeNull();
  });

  it('says nothing about an outlet it has never heard of', () => {
    expect(mentionFor('unknown.test', {})).toBeNull();
  });

  it('tags only the outlets whose account was corroborated and is alive', () => {
    // Was "every account is unverified" before anyone had looked. Research
    // settled 51 outlets; these are the ones that earned a tag.
    const tagged = Object.entries(TIKTOK_ACCOUNTS)
      .filter(([, a]) => a.verified)
      .map(([handle]) => handle);

    expect(tagged).toHaveLength(24);
    expect(tagged).toContain('mediapart.fr');
    expect(tagged).toContain('vert.eco');
  });

  it('keeps the outlets nobody could find, so the gap is not re-searched', () => {
    expect(TIKTOK_ACCOUNTS['lecanardenchaine.fr']?.username).toBeNull();
    expect(TIKTOK_ACCOUNTS['la-croix.com']?.username).toBeNull();
    // A desk is not a newsroom: its parent's account would credit the wrong one.
    expect(TIKTOK_ACCOUNTS['factuel.afp.com']?.username).toBeNull();
  });

  it('records an account it must never tag, so nobody re-adds it', () => {
    // @labreche is a private individual. @lepoint, without the "fr", is
    // another. Both are one plausible-looking search away from being tagged.
    expect(TIKTOK_ACCOUNTS['labreche.bsky.social']?.username).toBeNull();
    expect(TIKTOK_ACCOUNTS['labreche.bsky.social']?.note).toMatch(/NEVER use @labreche/);
    expect(TIKTOK_ACCOUNTS['lepoint.fr']?.username).toBe('lepointfr');
  });
});

describe('TIKTOK_ACCOUNTS — a verified claim must be checkable', () => {
  it('cites evidence for every account it calls verified', () => {
    // "Verified" means someone followed a link from the outlet's own site to
    // that profile. Without the link recorded, the claim cannot be re-checked
    // later, and an unre-checkable claim is how a copycat survives a review.
    const unevidenced = Object.entries(TIKTOK_ACCOUNTS)
      .filter(([, account]) => account.verified && !account.evidence)
      .map(([handle]) => handle);

    expect(unevidenced).toEqual([]);
  });

  it('records when every verified account last posted', () => {
    // Without the date the activity gate cannot run, so the account would be
    // silently dropped from captions rather than tagged.
    const undated = Object.entries(TIKTOK_ACCOUNTS)
      .filter(([, account]) => account.verified && !account.lastPostedOn)
      .map(([handle]) => handle);

    expect(undated).toEqual([]);
  });

  it('never calls an account verified without naming it', () => {
    const nameless = Object.entries(TIKTOK_ACCOUNTS)
      .filter(([, account]) => account.verified && !account.username)
      .map(([handle]) => handle);

    expect(nameless).toEqual([]);
  });
});

describe('mentionFor — an account that stopped posting is a dead tag', () => {
  // A real newsroom account that went quiet months ago is still the outlet's.
  // Tagging it sends readers to an abandoned profile and tells them the
  // newsroom left, so activity is a condition of tagging, not a nicety.
  const asOf = new Date('2026-12-18T12:00:00Z');
  const live = {
    username: 'outlet',
    verified: true,
    evidence: 'https://outlet.fr/',
    lastPostedOn: '2026-12-17',
  };

  it('tags an outlet still posting', () => {
    expect(mentionFor('outlet.fr', { 'outlet.fr': live }, asOf)).toBe('@outlet');
  });

  it('leaves a long-dormant account alone', () => {
    // Au Poste's real case: theirs, corroborated, last post 231 days ago.
    const dormant = { ...live, lastPostedOn: '2026-05-01' };

    expect(mentionFor('outlet.fr', { 'outlet.fr': dormant }, asOf)).toBeNull();
  });

  it('will not tag an account whose activity nobody recorded', () => {
    // Unknown is not "probably fine". The table is built on checkable claims.
    const { lastPostedOn, ...unmeasured } = live;

    expect(mentionFor('outlet.fr', { 'outlet.fr': unmeasured }, asOf)).toBeNull();
  });

  it('keeps a low-volume outlet that posts steadily', () => {
    // Le Monde diplomatique: 48 videos lifetime against millions elsewhere,
    // but posting every few days. Volume is not the measure; recency is.
    const monthly = { ...live, lastPostedOn: '2026-12-14' };

    expect(mentionFor('outlet.fr', { 'outlet.fr': monthly }, asOf)).toBe('@outlet');
  });

  it('states the window it applies, so it can be argued with', () => {
    expect(MAX_DAYS_SINCE_LAST_POST).toBe(30);
  });
});
