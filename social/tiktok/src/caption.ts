import type { Highlight, PublisherList } from './types.ts';
import { handleToDisplayName } from './displayNames.ts';
import { handleToHashtag } from './handleToHashtag.ts';
import { websiteFor } from './websiteFor.ts';
import { TIKTOK_ACCOUNTS, mentionFor, type TikTokAccount } from './tiktokMentions.ts';
// Ported from the site's own address builder so this package stands alone;
// a conformance test holds the two in step. Deriving the slug from the prose
// instead would already be wrong: the site writes the first of the month as
// "1", while French prose writes "1er".
import { htmlUrlFor } from './siteAddresses.ts';

const STATIC_HASHTAGS = ['#RevueDePresse', '#Médias', '#Bluesky', '#Actu', '#Presse', '#Journalisme'];
const WEBSITE_URL = 'revue-de-presse.org';
// The members page, deliberately without its #liste-medias-societaires
// fragment: TikTok reads a # run as a hashtag, so the fragment would be
// torn off the address and posted as a tag of its own.
const COOP_MEMBERS_URL = 'coop-medias.org/les-medias-independants/';

/**
 * The canonical page for this video's day and list, as the site declares it.
 *
 * The scheme is dropped because a TikTok caption renders a URL as plain
 * text — nobody taps it, somebody types it.
 */
function dayUrl(isoDate: string, list: PublisherList): string {
  return htmlUrlFor({ day: isoDate, list }).replace(/^https:\/\//, '');
}
const PLAY_STORE_URL = 'play.google.com/store/apps/details?id=org.revue_2_presse';

function uniqueInOrder<T>(xs: T[]): T[] {
  const seen = new Set<T>();
  const out: T[] = [];
  for (const x of xs) {
    if (!seen.has(x)) {
      seen.add(x);
      out.push(x);
    }
  }
  return out;
}

// What each list calls the publications it ranks. The sentence around it is
// shared, so the two captions read as one voice rather than two.
export type { PublisherList };

const WHOSE_PUBLICATIONS: Record<PublisherList, string> = {
  'fr': 'de presse',
  'coop-medias': 'des médias de Coop-médias',
};

// Midday UTC: far enough from either boundary that no timezone shifts the
// calendar date out from under the label.
function longDateFr(isoDate: string): string {
  const day = Number(isoDate.split('-')[2]);
  const written = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T12:00:00Z`));

  // French writes the first of the month as an ordinal, and only that one.
  return day === 1 ? written.replace(/\b1\b/, '1er') : written;
}

export function buildCaption(
  highlights: Highlight[],
  isoDate: string,
  list: PublisherList = 'fr',
  accounts: Record<string, TikTokAccount> = TIKTOK_ACCOUNTS,
  /**
   * When the caption is written. Whether an account counts as dormant is
   * judged against this, not against the day the video covers: a backfilled
   * video posted today still puts its tags in front of today's readers.
   */
  asOf: Date = new Date(),
): string {
  if (highlights.length === 0) {
    throw new Error('buildCaption: no highlights to render');
  }
  const sources = uniqueInOrder(highlights.map((h) => h.screenName));
  // An outlet with a confirmed account is tagged, so the mention reaches it.
  // Otherwise its own site is the next best credit — a Bluesky handle is a
  // domain the account proved it controls. Only a handle Bluesky lends
  // (`*.bsky.social`) leaves nothing but the name.
  const sourceList = sources
    .map(
      (handle) =>
        mentionFor(handle, accounts, asOf) ?? websiteFor(handle) ?? handleToDisplayName(handle),
    )
    .join(' · ');
  const sourceHashtags = uniqueInOrder(sources.map(handleToHashtag));
  const staticTags = STATIC_HASHTAGS.filter((t) => !sourceHashtags.includes(t));
  const hashtags = [...sourceHashtags, ...staticTags].join(' ');

  const caption = [
    `Top 3 des publications ${WHOSE_PUBLICATIONS[list]} parmi les plus relayées sur Bluesky le ${longDateFr(isoDate)}.`,
    '',
    `Au programme : ${sourceList}`,
    '',
    `🔗 ${dayUrl(isoDate, list)}`,
    ...(list === 'coop-medias' ? [`🤝 ${COOP_MEMBERS_URL}`] : []),
    `📱 ${PLAY_STORE_URL}`,
    '',
    hashtags,
  ].join('\n');

  if (caption.length > 2200) {
    throw new Error(`Caption exceeds TikTok limit: ${caption.length}/2200`);
  }
  return caption;
}
