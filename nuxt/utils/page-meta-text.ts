// The <title> and <meta name="description"> of every page.
//
// They lived nowhere until now: useHead() set links only, so all 1 954 HTML
// addresses fell through to the defaults in nuxt.config.ts and shared one
// title and one description. Identical titles are how a search engine
// recognises duplicates, and a result whose snippet is the same as every
// other result gives a reader nothing to choose by — the archive was
// competing with itself on both counts.
//
// Everything here is a pure function of the address: the day, the list and
// the ranking, which is all the address names. Nothing reads the clock and
// nothing reads the day's posts, so the same URL yields the same title on
// every render, on the server and in the browser alike. Titles drawn from
// the day's publications would say more, but they have to be generated once
// and stored, not recomputed per request; these are what the address alone
// can promise.

import type { DayVariant } from './addresses';
import { readableDate } from './markdown-digest';
import { PUBLISHER_LISTS } from './publisher-lists';
import { RANKING_CHOICES } from './rankings';

// The list the site shows without ?liste=, and the ranking it applies without
// ?classement=. An address that does not name them is not describing them, so
// neither is the title.
const DEFAULT_LIST = 'fr';
const DEFAULT_RANKING_CHOICE = 'fin-de-journee';

const listLabel = (variant: DayVariant): string =>
  PUBLISHER_LISTS.find((l) => l.id === variant.list)?.label ?? variant.list;

const rankingLabel = (variant: DayVariant): string =>
  (
    RANKING_CHOICES.find((c) => c.id === variant.ranking)?.label ??
    RANKING_CHOICES[0].label
  ).toLowerCase();

type Options = { home?: boolean };

// A search result cuts a title off around here, so a title longer than this
// is a title with its end hidden.
const MAX_TITLE = 60;

// Only what this address says that the default one does not. A dated page
// read with the site's own list and ranking carries the day and nothing
// else, so the common case stays short enough to survive a search result.
const qualifiersOf = (variant: DayVariant): string[] => {
  const qualifiers: string[] = [];
  if (variant.list !== DEFAULT_LIST) qualifiers.push(listLabel(variant));
  if (variant.ranking !== DEFAULT_RANKING_CHOICE) qualifiers.push(rankingLabel(variant));
  return qualifiers;
};

const withQualifiers = (base: string, variant: DayVariant): string => {
  const qualifiers = qualifiersOf(variant);
  return qualifiers.length > 0 ? `${base} — ${qualifiers.join(', ')}` : base;
};

export const titleFor = (variant: DayVariant, options: Options = {}): string => {
  if (options.home) return 'Revue de presse — top 10 quotidien des médias sur Bluesky';

  return withQualifiers(`Revue de presse du ${readableDate(variant.day)}`, variant);
};

// The same title, led by what the day was about. The weekday goes: it is the
// one part of the date a search never carries, and dropping it is what buys
// the room. Returns undefined rather than a cut-off title when the subject
// does not fit, so the page keeps the title it already had.
export const titleWithTopic = (variant: DayVariant, topic: string): string | undefined => {
  const date = new Date(`${variant.day}T12:00:00`).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const candidate = `${topic} — ${withQualifiers(`Revue de presse du ${date}`, variant)}`;
  return candidate.length <= MAX_TITLE ? candidate : undefined;
};

export const descriptionFor = (variant: DayVariant, options: Options = {}): string => {
  // Deliberately no count. The page shows at most ten publications and often
  // ten, but a thin day shows fewer, and a description that promises a number
  // the page does not deliver is the same false claim as "les 10 plus
  // relayées" was. The wording is the site's own, so the description and the
  // Markdown digest describe the day the same way.
  const subject = `les publications de ${listLabel(variant)} parmi les plus relayées sur Bluesky`;
  const ranking = `classées par ${rankingLabel(variant)}`;

  if (options.home) return `Chaque jour, ${subject} la veille, ${ranking}.`;
  return `Les publications de ${listLabel(variant)} parmi les plus relayées sur Bluesky le ${readableDate(variant.day)}, ${ranking}.`;
};

// The pages that are not a day: they carry no date, so their title and
// description are fixed text rather than a function of the address. Keyed by
// the view each page declares in definePageMeta, so a new page gets its own
// title by declaring a view rather than by editing the layout.
const STATIC_PAGE_META: Partial<Record<string, { title: string; description: string }>> = {
  legal: {
    // "Politique de confidentialité", not "Mentions légales": that is what
    // the page's own heading says, what the footer link promises, and what a
    // reviewer sent to verify the policy expects to read in the title bar.
    title: 'Politique de confidentialité — Revue de presse',
    description:
      'Les données que revue-de-presse.org collecte, celles reçues des plateformes ' +
      'tierces, leur conservation, et comment en demander la suppression.',
  },
  terms: {
    title: "Conditions d'utilisation — Revue de presse",
    description:
      "Les conditions d'utilisation de revue-de-presse.org : ce que le site publie, " +
      'ce que vous pouvez en reprendre, et à quelles conditions.',
  },
  contact: {
    title: 'Nous contacter — Revue de presse',
    description:
      "Écrire à l'équipe de revue-de-presse.org : signaler une erreur, proposer un média " +
      'à suivre, ou poser une question sur la méthode.',
  },
  support: {
    title: 'Nous soutenir — Revue de presse',
    description:
      'Soutenir revue-de-presse.org, un projet indépendant et sans publicité qui publie ' +
      'chaque jour les publications médias les plus relayées.',
  },
  sources: {
    title: 'Les médias suivis — Revue de presse',
    description:
      'La liste des médias dont les publications sont relevées chaque jour sur Bluesky, ' +
      'et les listes thématiques entre lesquelles le site permet de choisir.',
  },
  newsletter: {
    title: 'La lettre quotidienne — Revue de presse',
    description:
      'Recevoir chaque matin par e-mail les publications médias parmi les plus relayées ' +
      'sur Bluesky la veille. Une lettre par jour, rien d’autre.',
  },
  'newsletter-coop-medias': {
    title: 'La lettre quotidienne Coop-médias — Revue de presse',
    description:
      'Recevoir chaque matin par e-mail les publications de Coop-médias parmi les plus ' +
      'relayées sur Bluesky la veille. Une lettre par jour, rien d’autre.',
  },
};

// Undefined for 'main', the dated and home view: that one names a day, so its
// title comes from titleFor() rather than from a fixed string.
export const staticPageMeta = (
  view: string | undefined,
): { title: string; description: string } | undefined =>
  view ? STATIC_PAGE_META[view] : undefined;
