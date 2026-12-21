import { cleanText } from './clean-text';

const MAX = 150;
const MIN = 40;

const NOISE = /<https?:\/\/[^>]*>|\[[^\]]*\]\([^)]*\)|https?:\/\/\S+|\b[\w-]+\.[a-z]{2,}\/\S*/g;
const HANDLE = /(?<!\w)@[\w.-]+/g;
const INVISIBLE = /[‎‏‪-‮⁦-⁩]/g;
const APPENDED =
  /(?:\s*(?:⤵|👉|➡|➦|↪|⬇|▶|🔗)).*$|\s*\bPar\s+\S.*$|\s*\b(?:Lire|À lire|A lire|Suivre|En direct|Notre direct|Notre live|Thread|Abonnés)\b.*$/su;
const LEADING = /^[^\p{L}\p{N}«"“[]+/u;
const KICKER = /^\[[^\]]*\]\s*/u;
const TRAILING = /[\s,;:·—–(\[]+$/u;
const END = /(?<![A-ZÀ-Þ])\.(?=\s|$)|\n/u;

const balanced = (s: string): boolean =>
  s.split('«').length === s.split('»').length &&
  s.split('“').length === s.split('”').length &&
  s.split('(').length === s.split(')').length &&
  s.split('[').length === s.split(']').length &&
  (s.match(/"/g)?.length ?? 0) % 2 === 0;

const PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['\u00ab', '\u00bb'],
  ['\u201c', '\u201d'],
  ['(', ')'],
  ['[', ']'],
];

// A lead carrying a delimiter it never matches — a smiley's bracket, a
// quotation opened and left open — keeps its words and loses the stray mark.
const withoutUnmatched = (text: string): string => {
  const drop = new Set<number>();

  for (const [open, close] of PAIRS) {
    const opened: number[] = [];
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === open) opened.push(i);
      else if (text[i] === close && opened.pop() === undefined) drop.add(i);
    }
    for (const i of opened) drop.add(i);
  }

  const quotes: number[] = [];
  for (let i = 0; i < text.length; i += 1) if (text[i] === '"') quotes.push(i);
  if (quotes.length % 2 === 1) drop.add(quotes[quotes.length - 1] as number);

  let out = '';
  for (let i = 0; i < text.length; i += 1) if (!drop.has(i)) out += text[i];

  return out;
};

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
  t = t.replace(APPENDED, '').replace(LEADING, '').replace(KICKER, '').replace(LEADING, '');
  const end = END.exec(t);
  if (end) t = t.slice(0, end.index + (t[end.index] === '.' ? 1 : 0));
  return t.replace(TRAILING, '').trim();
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

// What one post offers, judged on everything but length. A sentence can be
// too short to say anything, cut off mid-quotation, or something this site
// will not repeat; none of that is fixable. Length is, now that a title can
// shorten a lead and mark it.
const soundLead = (body: string | undefined): string | undefined => {
  if (!body) return undefined;
  const sentence = leadSentence(body);
  if (sentence.length < MIN) return undefined;
  if (!balanced(sentence)) return undefined;
  if (isRefused(sentence)) return undefined;
  return sentence;
};

// What one post offers a description, which quotes whole sentences and so
// cannot take one that runs past the line a reader will see.
export const usableLead = (body: string | undefined): string | undefined => {
  const sentence = soundLead(body);
  return sentence !== undefined && sentence.length <= MAX ? sentence : undefined;
};

// What the leading publication gives the title. Length is not judged here:
// a title shortens and marks what it cannot take whole, and a lead ending on
// a stray bracket is cut back rather than thrown away. Only a post with no
// words at all, or one this site will not repeat, yields nothing.
export const titleLead = (body: string | undefined): string | undefined => {
  if (!body) return undefined;
  const sentence = leadSentence(body);
  const kept = (balanced(sentence) ? sentence : withoutUnmatched(sentence))
    .replace(/\s+/g, ' ')
    .replace(TRAILING, '')
    .trim();

  if (kept.length === 0) return undefined;
  if (isRefused(kept)) return undefined;

  return kept;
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

// What a day gives its page: the headline for the title, and the publications
// after it for the description.
export type DayLeads = { title?: string; digest: string[] };

// The title speaks for the day's first place and for nothing else. It never
// moves to the second because the first was awkward to quote: a page whose
// title named a post other than the one ranked first above it would be
// disagreeing with itself.
//
// The description then takes the publications after it, by post and not by
// sentence: the title's post is skipped even when its lead was too long for
// the description to quote, so the two never speak for the same publication.
export const dayLeads = (posts: HasText[]): DayLeads => {
  const title = titleLead(posts[0]?.body);
  const spoken = title === undefined ? -1 : 0;

  const digest: string[] = [];
  for (const [index, post] of posts.entries()) {
    if (index === spoken) continue;
    const sentence = usableLead(post?.body);
    if (sentence === undefined || digest.includes(sentence)) continue;
    digest.push(sentence);
    if (digest.length === DIGEST) break;
  }

  // A day quotable exactly once keeps that sentence in both places: saying it
  // twice beats leaving the page undescribed.
  if (digest.length === 0 && title !== undefined) digest.push(title);
  return { title, digest };
};

// How much of a lead a title carries before it hands over to the date. The
// sentence itself is already bounded; this only keeps the date in view.
const HEADLINE = 110;

const withoutOrphanBracket = (kept: string): string => {
  const open = kept.lastIndexOf('[');
  if (open === -1 || kept.indexOf(']', open) !== -1) return kept;
  const before = kept.slice(0, open).replace(TRAILING, '');
  return before.length > 0 ? before : kept;
};

// The lead as a title says it: whole when it fits, and otherwise cut at a
// word and marked, so a reader can see the sentence goes on rather than
// meeting it broken off mid-thought.
export const headlineOf = (sentence: string): string => {
  if (sentence.length <= HEADLINE) return sentence;
  const window = sentence.slice(0, HEADLINE);
  const cut = window.lastIndexOf(' ');
  const kept = withoutOrphanBracket((cut > 0 ? window.slice(0, cut) : window).replace(TRAILING, ''));
  return `${kept}…`;
};
