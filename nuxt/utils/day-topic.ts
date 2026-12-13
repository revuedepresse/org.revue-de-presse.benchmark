import { excerptFor, usableLead } from './day-excerpt';

const ARTICLE = /^(?:l[ae]s?|l['’]|du|des|de|aux?|un|une|en|a|à)$/iu;

const LABEL = new Set([
  'exclusif', 'info', 'infos', 'tribune', 'enquête', 'enquete', 'reportage',
  'edito', 'édito', 'direct', 'urgent', 'alerte', 'analyse', 'décryptage',
  'decryptage', 'entretien', 'interview', 'portrait', 'vidéo', 'video',
  'articles', 'revue', 'opinion', 'chronique', 'billet', 'live',
]);

const BOUNDARY = /[,.;:!?]$/u;

// The title already carries the day. A subject naming another date reads as a
// mistake next to it: "L'Humanité du 26 mai — Revue de presse du 25 mai 2025".
const DATED =
  /\b\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\b/iu;

const isLabel = (topic: string): boolean =>
  LABEL.has(topic.toLowerCase().replace(/[^\p{L}]/gu, ''));

// What a post names before its colon: "Affaire X : ...", "Gaza : ...".
const namedBeforeColon = (sentence: string): string | undefined => {
  const match = /^([^:«»"]{2,60}?)\s*:\s+\S/u.exec(sentence);
  if (!match) return undefined;
  const topic = match[1]!.trim();
  if (!/\p{Lu}/u.test(topic) || /[.!?]/u.test(topic)) return undefined;
  return topic;
};

// A proper name of two words or more. One capitalised word is never enough:
// French capitalises the first word of every sentence, so "Stupeur" and
// "Articles" are shaped exactly like "Bercy" and only a lexicon could tell
// them apart.
const properName = (sentence: string): string | undefined => {
  const kept: string[] = [];
  for (const raw of sentence.split(/\s+/)) {
    if (kept.length === 0 && ARTICLE.test(raw.replace(/[^\p{L}’']/gu, ''))) continue;
    const stop = BOUNDARY.test(raw);
    const word = raw.replace(/[),.;:!?«»"'’]+$/u, '');
    if (word.length === 0 || !/^\p{Lu}/u.test(word)) break;
    kept.push(word);
    if (stop || kept.length === 4) break;
  }
  if (kept.length < 2) return undefined;
  return kept.join(' ');
};

export const topicOf = (sentence: string): string | undefined => {
  const topic = namedBeforeColon(sentence) ?? properName(sentence);
  if (topic === undefined || isLabel(topic) || DATED.test(topic)) return undefined;
  return topic;
};

// The subject of the very sentence the description quotes, so a page's title
// and its description speak about the same post.
export const topicFor = (posts: { body: string }[]): string | undefined => {
  const sentence = excerptFor(posts);
  return sentence === undefined ? undefined : topicOf(sentence);
};

export type DayLead = { sentence: string; topic?: string };

// What the page says about itself, taken from one post so the title and the
// description can never describe two different stories. The first post that
// both reads well and names its subject wins; if no post names one, the page
// keeps the first readable post for its description and a title that names
// only the day. Preferring a post that supplies both costs rank — the post
// chosen sits lower in the day's order than the first readable one — and
// buys a title that says what the day held.
export const dayLead = (posts: { body: string }[]): DayLead | undefined => {
  let readable: string | undefined;
  for (const post of posts) {
    const sentence = usableLead(post?.body);
    if (sentence === undefined) continue;
    if (readable === undefined) readable = sentence;
    const topic = topicOf(sentence);
    if (topic !== undefined) return { sentence, topic };
  }
  return readable === undefined ? undefined : { sentence: readable };
};
