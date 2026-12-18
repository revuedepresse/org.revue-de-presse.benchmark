import { describe, expect, it } from 'vitest';
import { TIKTOK_ACCOUNTS, mentionFor } from '../src/tiktokMentions.ts';

describe('mentionFor', () => {
  it('mentions an outlet whose TikTok account was confirmed', () => {
    expect(mentionFor('example.test', { 'example.test': { username: 'example', verified: true } }))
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

  it('ships with every account unverified, so no post can tag anyone yet', () => {
    const tagged = Object.entries(TIKTOK_ACCOUNTS).filter(([, a]) => a.verified);

    expect(tagged).toEqual([]);
  });

  it('records a candidate username only where there was evidence for one', () => {
    // franceinfo and the HuffPost were the only two the search evidenced.
    expect(TIKTOK_ACCOUNTS['francetvinfo.fr']?.username).toBe('franceinfo');
    expect(TIKTOK_ACCOUNTS['huffingtonpost.fr']?.username).toBe('lehuffpostfr');
    expect(TIKTOK_ACCOUNTS['mediapart.fr']?.username).toBeNull();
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

  it('never calls an account verified without naming it', () => {
    const nameless = Object.entries(TIKTOK_ACCOUNTS)
      .filter(([, account]) => account.verified && !account.username)
      .map(([handle]) => handle);

    expect(nameless).toEqual([]);
  });
});
