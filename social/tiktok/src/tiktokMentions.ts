/**
 * Which TikTok account, if any, belongs to each outlet we rank.
 *
 * A Bluesky handle does not imply a TikTok username, and several of these
 * outlets may have no TikTok presence at all, so nothing here is derived:
 * each row is a claim a person has to check. `verified` stays false until
 * someone has opened the account and confirmed it is the outlet's own —
 * until then the caption names the outlet in words instead of tagging it,
 * because an @mention aimed at the wrong username tags a stranger.
 */
export type TikTokAccount = {
  /** The handle after the @, or null when no candidate has been found. */
  username: string | null;
  /** True only once a person has confirmed this is the outlet's own account. */
  verified: boolean;
  /** Where the candidate came from, for whoever checks it. */
  note?: string;
  /**
   * The URL that establishes the account is the outlet's own — normally a
   * page on the outlet's own domain linking to the TikTok profile. Required
   * whenever `verified` is true: a claim nobody can re-check is how a
   * copycat survives the next review.
   */
  evidence?: string;
};

export const TIKTOK_ACCOUNTS: Record<string, TikTokAccount> = {
  'francetvinfo.fr': {
    username: 'franceinfo',
    verified: false,
    note: 'tiktok.com/@franceinfo — public broadcaster, ~3.4M followers; unconfirmed',
  },
  'huffingtonpost.fr': {
    username: 'lehuffpostfr',
    verified: false,
    note: 'tiktok.com/@lehuffpostfr — ~345K followers; unconfirmed',
  },
  // Searched and not found on TikTok. Null is a finding, not a gap: it says
  // somebody looked. Mediapart's "compte officiel" is on Mastodon.
  'mediapart.fr': { username: null, verified: false, note: 'no TikTok account found' },
  'arte.fr': { username: null, verified: false, note: 'no TikTok account found' },
  'liberation.fr': { username: null, verified: false, note: 'no TikTok account found' },
  'lemonde.fr': { username: null, verified: false, note: 'no TikTok account found' },
};

/** The `@name` to put in a caption, or null when tagging would be a guess. */
export function mentionFor(
  handle: string,
  accounts: Record<string, TikTokAccount> = TIKTOK_ACCOUNTS,
): string | null {
  const account = accounts[handle];
  if (!account?.verified || !account.username) {
    return null;
  }

  return `@${account.username}`;
}
