import { cleanText } from './clean-text';

const MAX = 150;
const MIN = 40;

const NOISE = /<https?:\/\/[^>]*>|\[[^\]]*\]\([^)]*\)|https?:\/\/\S+|\b[\w-]+\.[a-z]{2,}\/\S*/g;
const HANDLE = /(?<!\w)@[\w.-]+/g;
const INVISIBLE = /[‎‏‪-‮⁦-⁩]/g;
const APPENDED =
  /(?:\s*(?:⤵|👉|➡|➦|↪|⬇|▶|🔗)).*$|\s*\bPar\s+\S.*$|\s*\b(?:Lire|À lire|A lire|Suivre|En direct|Notre direct|Notre live|Thread|Abonnés)\b.*$/su;
const LEADING = /^[^\w«"“]+/u;
const END = /(?<![A-ZÀ-Þ])\.(?=\s|$)|\n/u;

const balanced = (s: string): boolean =>
  s.split('«').length === s.split('»').length &&
  s.split('“').length === s.split('”').length &&
  s.split('(').length === s.split(')').length &&
  (s.match(/"/g)?.length ?? 0) % 2 === 0;

const SLURS = [
  'bougnoule', 'bicot', 'negre', 'negresse', 'negro', 'youpin', 'raton',
  'pede', 'pedale', 'fiotte', 'gouine', 'pute', 'salope',
];

const fold = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const INNOCENT = /\bratons? laveurs?\b|\brio negro\b|\bpedales? (?:sur|a la place)\b/g;

const MASKED = /\p{L}\*+\p{L}/u;

export const isRefused = (text: string): boolean => {
  if (MASKED.test(text)) return true;
  const folded = fold(text).replace(INNOCENT, ' ');
  return SLURS.some((slur) => new RegExp(`(?<![\\p{L}-])${fold(slur)}s?(?![\\p{L}-])`, 'u').test(folded));
};

type HasText = { body: string };

const firstSentenceOf = (line: string): string => {
  let t = line.replace(/\s+/g, ' ').trim();
  t = t.replace(APPENDED, '').replace(LEADING, '');
  const end = END.exec(t);
  if (end) t = t.slice(0, end.index + (t[end.index] === '.' ? 1 : 0));
  return t.replace(/[\s,;:·—–(\[]+$/u, '').trim();
};

export const leadSentence = (text: string): string => {
  const stripped = cleanText(text).replace(INVISIBLE, ' ').replace(NOISE, ' ').replace(HANDLE, ' ');
  const lines = stripped.split('\n').map((line) => line.trim()).filter(Boolean);
  for (const line of lines.slice(0, 3)) {
    const sentence = firstSentenceOf(line);
    if (sentence.length >= MIN) return sentence;
  }
  return lines.length > 0 ? firstSentenceOf(lines[0] ?? '') : '';
};

// What one post offers the page, or nothing if it offers nothing usable.
export const usableLead = (body: string | undefined): string | undefined => {
  if (!body) return undefined;
  const sentence = leadSentence(body);
  if (sentence.length < MIN || sentence.length > MAX) return undefined;
  if (!balanced(sentence)) return undefined;
  if (isRefused(sentence)) return undefined;
  return sentence;
};

export const excerptFor = (posts: HasText[]): string | undefined => {
  for (const post of posts) {
    const sentence = usableLead(post?.body);
    if (sentence !== undefined) return sentence;
  }
  return undefined;
};

// How many publications a page speaks for in its description. The title
// already carries the first headline; a description that stopped there would
// spend a second line of a search result repeating the first.
const DIGEST = 3;

// The day's leading publications in their own words, most relayed first, each
// sentence kept whole. A post that repeats a sentence already taken is passed
// over: two outlets covering one story should not fill the day's digest.
export const leadsFor = (posts: HasText[], count: number = DIGEST): string[] => {
  const leads: string[] = [];
  for (const post of posts) {
    const sentence = usableLead(post?.body);
    if (sentence === undefined || leads.includes(sentence)) continue;
    leads.push(sentence);
    if (leads.length === count) break;
  }
  return leads;
};

// Those leads as one description, past the one the title already carries.
// A search result shows about 160 characters of a description and the first
// lead fills some 100 of them, so opening on it again would spend most of
// what a reader sees repeating the title above it.
//
// When a day offers nothing but the title's own sentence, that sentence is
// better than no description at all: four days in nine years are quotable
// exactly once.
//
// The separator is a middot rather than a full stop: these are separate
// headlines, not a paragraph, and a stop would read as though the next one
// continued the last.
export const digestOf = (leads: string[]): string | undefined => {
  const rest = leads.length > 1 ? leads.slice(1) : leads;
  return rest.length > 0 ? rest.join(' · ') : undefined;
};

export const digestFor = (posts: HasText[]): string | undefined =>
  digestOf(leadsFor(posts, DIGEST + 1));

// How much of a lead a title carries before it hands over to the date. The
// sentence itself is already bounded; this only keeps the date in view.
const HEADLINE = 110;

// The lead as a title says it: whole when it fits, and otherwise cut at a
// word and marked, so a reader can see the sentence goes on rather than
// meeting it broken off mid-thought.
export const headlineOf = (sentence: string): string => {
  if (sentence.length <= HEADLINE) return sentence;
  const window = sentence.slice(0, HEADLINE);
  const cut = window.lastIndexOf(' ');
  const kept = (cut > 0 ? window.slice(0, cut) : window).replace(/[\s,;:·—–(\[]+$/u, '');
  return `${kept}…`;
};
