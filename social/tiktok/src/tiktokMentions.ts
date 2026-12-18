/**
 * Which TikTok account, if any, belongs to each outlet we rank.
 *
 * A Bluesky handle does not imply a TikTok username, and several of these
 * outlets have no TikTok presence at all, so nothing here is derived: each
 * row is a claim somebody checked. Two conditions gate a mention, and both
 * exist because of a real account this table had to reject.
 *
 * `verified` says the profile was corroborated from a property the outlet
 * controls. A convincing bio and a large following are exactly what a good
 * impersonation has: TikTok's @labreche is a private individual, and
 * @lepoint, @sudouest, @charliehebdo and @lesjours are strangers or empty
 * squats holding a newsroom's name. Tagging one of those puts a stranger in
 * front of our readers.
 *
 * `lastPostedOn` says the account is alive. Au Poste's account is genuinely
 * theirs and had not posted for 231 days; a mention there sends readers to
 * an abandoned profile and implies the newsroom left. Recency is the measure
 * rather than volume, because volume punishes the wrong accounts — Disclose
 * had 7 videos because it had just launched, and Le Monde diplomatique posts
 * a few times a month on purpose.
 *
 * Because `lastPostedOn` is frozen when a row is written, the table decays
 * towards silence: an outlet that stops posting drops out of the captions
 * once its recorded date ages past the window, without anyone noticing. That
 * is the safe direction to fail. Re-checking the dates is how a row comes
 * back, and the note on each unverified row says what a checker should look
 * for.
 */
export type TikTokAccount = {
  /** The handle after the @, or null when no candidate has been found. */
  username: string | null;
  /** True only once the account was corroborated from the outlet's own property. */
  verified: boolean;
  /** Where the candidate came from, for whoever checks it. */
  note?: string;
  /**
   * The URL that establishes the account is the outlet's own — a page on a
   * property the outlet controls (its site, or its own channel elsewhere)
   * linking to the TikTok profile. Required whenever `verified` is true: a
   * claim nobody can re-check is how a copycat survives the next review.
   */
  evidence?: string;
  /**
   * ISO date of the newest post seen on the profile. Required whenever
   * `verified` is true, and the reason a dormant account is not tagged.
   */
  lastPostedOn?: string;
};

/**
 * How long after its last post an account still counts as live.
 *
 * Thirty days is a judgment call, not a measurement: it keeps the monthlies
 * and drops accounts that have gone quiet for a season. Both of the accounts
 * it currently excludes were confirmed as the outlet's own.
 */
export const MAX_DAYS_SINCE_LAST_POST = 30;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const TIKTOK_ACCOUNTS: Record<string, TikTokAccount> = {
  // ── French press ──────────────────────────────────────────────────────
  'humanite.fr': {
    username: 'lhumanitefr',
    verified: true,
    evidence: 'https://www.youtube.com/user/humanitefr',
    lastPostedOn: '2026-12-18',
  },
  'mediapart.fr': {
    username: 'mediapartfr',
    verified: true,
    evidence: 'https://www.youtube.com/user/mediapart',
    lastPostedOn: '2026-12-17',
  },
  'lemonde.fr': {
    username: 'lemondefr',
    verified: true,
    evidence: 'https://www.lemonde.fr/',
    lastPostedOn: '2026-12-18',
  },
  'liberation.fr': {
    username: 'liberation.fr',
    verified: true,
    evidence: 'https://www.youtube.com/@liberation',
    lastPostedOn: '2026-12-18',
  },
  'afp.com': {
    username: 'afpfr',
    verified: true,
    evidence: 'https://linktr.ee/afpfr',
    lastPostedOn: '2026-12-18',
  },
  'franceculture.fr': {
    username: 'franceculture',
    verified: true,
    evidence: 'https://www.franceculture.fr/',
    lastPostedOn: '2026-12-16',
  },
  'artefr.bsky.social': {
    username: 'artefr',
    verified: true,
    evidence: 'https://www.arte.tv/fr/',
    lastPostedOn: '2026-12-18',
  },
  'franceinfo.fr': {
    username: 'franceinfo',
    verified: true,
    evidence: 'https://www.franceinfo.fr/',
    lastPostedOn: '2026-12-18',
  },
  'rfi.fr': {
    username: 'rfi',
    verified: true,
    evidence: 'https://rfi.my/TKfr',
    lastPostedOn: '2026-12-18',
  },
  'telerama.bsky.social': {
    username: 'teleramafr',
    verified: true,
    evidence: 'https://www.telerama.fr/',
    lastPostedOn: '2026-12-15',
  },
  'france24.com': {
    username: 'france24',
    verified: true,
    evidence: 'https://f24.my/TKfr',
    lastPostedOn: '2026-12-18',
  },
  'leparisien.fr': {
    username: 'leparisien',
    verified: true,
    evidence: 'https://www.leparisien.fr/',
    lastPostedOn: '2026-12-18',
  },
  'huffingtonpost.fr': {
    username: 'lehuffpostfr',
    verified: true,
    evidence: 'https://www.huffingtonpost.fr/',
    lastPostedOn: '2026-12-17',
  },
  'monde-diplomatique.fr': {
    username: 'mondediplo',
    verified: true,
    evidence: 'https://www.monde-diplomatique.fr/',
    lastPostedOn: '2026-12-14',
  },
  'courrierinter.bsky.social': {
    username: 'courrierinter',
    verified: true,
    evidence: 'https://www.courrierinternational.com/',
    lastPostedOn: '2026-12-18',
  },
  'nouvelobs.com': {
    username: 'nouvelobs',
    verified: true,
    evidence: 'https://www.nouvelobs.com/',
    lastPostedOn: '2026-12-18',
  },
  'franceinter.fr': {
    username: 'france.inter',
    verified: true,
    evidence: 'https://www.franceinter.fr/',
    lastPostedOn: '2026-12-18',
  },
  'lepoint.fr': {
    username: 'lepointfr',
    verified: true,
    // Le Point's own footer omits TikTok; their YouTube channel lists it, and
    // that channel's other links match the footer exactly, so it is theirs.
    // Note the trap this row exists to avoid: @lepoint, without the "fr", is
    // a private individual.
    evidence: 'https://www.youtube.com/@LePoint/about',
    lastPostedOn: '2026-12-18',
  },

  // ── Coop-médias ───────────────────────────────────────────────────────
  'vert.eco': {
    username: 'vert_le_media',
    verified: true,
    evidence: 'https://vert.eco/',
    lastPostedOn: '2026-12-18',
  },
  'splann.org': {
    username: 'splannenquetes',
    verified: true,
    evidence: 'https://splann.org/',
    lastPostedOn: '2026-12-17',
  },
  'lemediatv.bsky.social': {
    username: 'lemediatv',
    verified: true,
    evidence: 'https://www.youtube.com/channel/UCT67YOMntJxfRnO_9bXDpvw/about',
    lastPostedOn: '2026-12-18',
  },
  'ladeferlante.bsky.social': {
    username: 'ladeferlanterevue',
    verified: true,
    // Weaker than the others: the chain runs site → Bluesky → linktr.ee →
    // TikTok. Every hop is theirs, but it is three hops rather than a footer.
    evidence: 'https://linktr.ee/LaDeferlante',
    lastPostedOn: '2026-12-03',
  },
  'mob-media.info': {
    username: 'mob_democratie',
    verified: true,
    evidence: 'https://mob-media.info/',
    lastPostedOn: '2026-12-16',
  },
  'journalfakir.bsky.social': {
    username: 'journalfakir',
    verified: true,
    evidence: 'https://fakirpresse.info/',
    lastPostedOn: '2026-12-18',
  },

  // ── Confirmed theirs, but not posting enough to tag ────────────────────
  'auposte.media': {
    username: 'au.poste',
    verified: false,
    note: 'theirs, but last post 2026-05-01 — dormant. Bare @auposte is empty; the live one is @au.poste',
  },
  'politis.fr': {
    username: 'politis_fr',
    verified: false,
    note: 'last post 2026-11-16 after a burst — paused rather than abandoned; recheck',
  },
  'arretsurimages.net': {
    username: 'arretsurimages',
    verified: false,
    note: 'no corroboration from their own site, and nothing posted in December',
  },

  // ── Plausible, uncorroborated: a person should look before these are tagged
  'sudouest.fr': {
    username: 'journalsudouest',
    verified: false,
    note: 'TikTok-verified, 4340 videos, bio links sudouest.fr — but their site is behind bot protection, so no own-site link could be read',
  },
  'disclose.ngo': {
    username: 'disclose.ngo',
    verified: false,
    note: 'bio links soutenir.disclose.ngo; nothing on their own site, YouTube or Bluesky links it. Newly launched, posting steadily',
  },
  'reporterre.net': {
    username: 'reporterre_media',
    verified: false,
    note: 'handle matches the Instagram their own site links; site lists no TikTok',
  },
  'bonpote.com': {
    username: 'bonpoteofficiel',
    verified: false,
    note: 'bio carries "Bonpote.com" as plain text; handle matches their site-linked Facebook and YouTube',
  },
  'blast-info.fr': {
    username: 'blast_officiel',
    verified: false,
    note: 'bio links blast-info.fr/devenir-societaire — strongest of the uncorroborated rows',
  },
  'streetpress.bsky.social': {
    username: 'streetpress_',
    verified: false,
    note: 'recorded in Wikidata (P7085); their own site lists no TikTok',
  },
  'histoires-crepues.bsky.social': {
    username: 'histoires_crepues',
    verified: false,
    note: 'recorded in Wikidata (P7085); their own site lists no TikTok',
  },
  'basta.media': {
    username: 'basta_media',
    verified: false,
    note: "bio is Basta!'s own tagline; their site lists no TikTok",
  },
  'rue89strasbourg.com': {
    username: 'rue89strasbourg',
    verified: false,
    note: 'active but thin — roughly two posts a month on 1098 followers',
  },
  'alternatives-economiques.fr': {
    username: 'alter_eco',
    verified: false,
    note: 'DO NOT TAG without a human check: handle does not match their X handle, their site could not be read, and "Alter Eco" is also a food brand',
  },

  // ── Dormant or reserved handles: never tag ─────────────────────────────
  'marsactu.fr': {
    username: 'marsactu',
    verified: false,
    note: '0 videos, and their own link page lists every other network but deliberately omits TikTok',
  },
  'rue89lyon.fr': {
    username: 'rue89lyon',
    verified: false,
    note: '1 video, 20 followers, empty bio',
  },
  'mediacites.fr': {
    username: 'mediacites',
    verified: false,
    note: 'bio copied from their Bluesky, no link back from their site',
  },

  // ── Searched and not found. Null is a finding: it says somebody looked. ──
  'lecanardenchaine.fr': { username: null, verified: false, note: 'no TikTok; their footer lists none' },
  'la-croix.com': { username: null, verified: false, note: 'no TikTok; their own linktree omits it. @lacroix and @la.croix are empty squats' },
  'charliehebdo.fr': { username: null, verified: false, note: 'no TikTok; @charliehebdo is an empty squat' },
  'larevuedesmedias.ina.fr': { username: null, verified: false, note: 'no TikTok; no plausible handle exists' },
  'lesjours.fr': { username: null, verified: false, note: 'no TikTok; @lesjours is an unrelated personal account' },
  'cafepedagogique.bsky.social': { username: null, verified: false, note: 'no TikTok' },
  'rue89bordeaux.bsky.social': { username: null, verified: false, note: 'no TikTok' },
  'lesnnews.bsky.social': { username: null, verified: false, note: 'no TikTok under either name (Les Nouvelles News)' },
  'labreche.bsky.social': {
    username: null,
    verified: false,
    note: 'no TikTok. NEVER use @labreche: it is a private individual, not the journal',
  },
  // Desks, not newsrooms. Their parents have accounts, but tagging AFP or
  // Le Monde for a desk's post credits the wrong newsroom.
  'factuel.afp.com': { username: null, verified: false, note: "AFP's fact-checking desk; no account of its own" },
  'pixelsfr.bsky.social': { username: null, verified: false, note: "Le Monde's tech desk; no account of its own" },
};

/** The `@name` to put in a caption, or null when tagging would be a guess. */
export function mentionFor(
  handle: string,
  accounts: Record<string, TikTokAccount> = TIKTOK_ACCOUNTS,
  asOf: Date = new Date(),
): string | null {
  const account = accounts[handle];
  if (!account?.verified || !account.username || !account.lastPostedOn) {
    return null;
  }

  const daysSince = (asOf.getTime() - Date.parse(`${account.lastPostedOn}T12:00:00Z`)) / MS_PER_DAY;
  if (daysSince > MAX_DAYS_SINCE_LAST_POST) {
    return null;
  }

  return `@${account.username}`;
}
