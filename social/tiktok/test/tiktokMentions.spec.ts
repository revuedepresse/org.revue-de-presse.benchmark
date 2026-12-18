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
