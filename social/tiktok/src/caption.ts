import type { Highlight, PublisherList } from './types.ts';
import { handleToDisplayName } from './displayNames.ts';
import { handleToHashtag } from './handleToHashtag.ts';
import { websiteFor } from './websiteFor.ts';
import { TIKTOK_ACCOUNTS, mentionFor, type TikTokAccount } from './tiktokMentions.ts';
import { htmlUrlFor } from './siteAddresses.ts';

const STATIC_HASHTAGS = ['#RevueDePresse', '#Médias', '#Bluesky', '#Actu', '#Presse', '#Journalisme'];
const WEBSITE_URL = 'revue-de-presse.org';
const COOP_MEMBERS_URL = 'coop-medias.org/les-medias-independants/';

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

export type { PublisherList };

const WHOSE_PUBLICATIONS: Record<PublisherList, string> = {
  'fr': 'de presse',
  'coop-medias': 'des médias de Coop-médias',
};

function longDateFr(isoDate: string): string {
  const day = Number(isoDate.split('-')[2]);
  const written = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T12:00:00Z`));

  return day === 1 ? written.replace(/\b1\b/, '1er') : written;
}

export function buildCaption(
  highlights: Highlight[],
  isoDate: string,
  list: PublisherList = 'fr',
  accounts: Record<string, TikTokAccount> = TIKTOK_ACCOUNTS,
  asOf: Date = new Date(),
): string {
  if (highlights.length === 0) {
    throw new Error('buildCaption: no highlights to render');
  }
  const sources = uniqueInOrder(highlights.map((h) => h.screenName));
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
    `Top ${highlights.length} des publications ${WHOSE_PUBLICATIONS[list]} parmi les plus relayées sur Bluesky le ${longDateFr(isoDate)}.`,
    '',
    `Au programme : ${sourceList}`,
    '',
    `🔗 ${dayUrl(isoDate, list)}`,
    ...(list === 'coop-medias' ? [`📰 ${COOP_MEMBERS_URL}`] : []),
    `📱 ${PLAY_STORE_URL}`,
    '',
    hashtags,
  ].join('\n');

  if (caption.length > 2200) {
    throw new Error(`Caption exceeds TikTok limit: ${caption.length}/2200`);
  }
  return caption;
}
