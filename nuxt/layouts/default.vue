<script setup lang="ts">
import type { ViewKey } from '~/types/page-meta';
import {
  canonicalForHome,
  canonicalForHtml,
  markdownUrlFor,
  parseDatedPath,
  type DayVariant,
} from '~/utils/addresses';
import { yesterdayYmd } from '~/utils/dates';
import { publisherListFromQuery } from '~/utils/publisher-lists';
import { selectedRankingChoice } from '~/utils/rankings';

// One AppShell for every page. Pages only declare which view they show
// (definePageMeta({ view })), so navigating between them swaps the main
// panel instead of unmounting and rebuilding the header, calendar and sidebar.
const route = useRoute();
const config = useRuntimeConfig();

const view = computed<ViewKey>(() => route.meta.view ?? 'main');
const emptyMessageKey = computed(() => route.meta.emptyMessageKey);
// Which day `/` means. Resolved once on the server and carried in the payload,
// never recomputed in the browser.
//
// `new Date()` here would run twice — once rendering, once hydrating — and the
// server's timezone is not the visitor's. For part of every day the two land on
// different dates, and then SSR marks one cell selected while the hydrated
// client believes another: Vue keeps the server's class, and the next
// navigation clears only the cell the client thought was selected, leaving two
// days highlighted at once. It is also the day the site published, which is a
// property of the site rather than of where the reader happens to be, so the
// server's answer is the right one — and the one the sitemap, the feeds and
// llms.txt already use.
const homeDay = useState('home-day', () => yesterdayYmd());

// The site's current day, derived from the same pinned value as the day `/`
// shows, so the two can never drift apart across a midnight.
const siteToday = computed(() => {
  const [y, m, d] = homeDay.value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + 1);
  return date;
});

const initialDate = computed(() => {
  // `/` always means yesterday's top 10, even when arriving from another day.
  if (route.path === '/') {
    const [y, m, d] = homeDay.value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const day = route.params.day;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
});

// Which of the six readings of a dated page this is, or undefined when the
// route is not a dated page. The address names a dimension only when it is not
// the default, so the variant is read back from the query rather than assumed.
//
// This lives in the layout rather than in the dated page component because
// pages/[day].vue is the parent route and renders no <NuxtPage />: the child
// at pages/[day]/actualites-du-[localizedDate].vue never mounts, so a
// useHead() there would never run. The layout does render, on every route.
const datedVariant = computed<DayVariant | undefined>(() => {
  const parsed = parseDatedPath(route.path);
  if (!parsed || parsed.markdown) return undefined;
  return {
    day: parsed.day,
    list: publisherListFromQuery(route.query.liste),
    ranking: selectedRankingChoice(
      route.query.classement,
      config.public.defaultRanking as string,
    ),
  };
});

const homeVariant = computed<DayVariant | undefined>(() => {
  if (route.path !== '/') return undefined;
  return {
    day: homeDay.value,
    list: publisherListFromQuery(route.query.liste),
    ranking: selectedRankingChoice(
      route.query.classement,
      config.public.defaultRanking as string,
    ),
  };
});

useHead(() => {
  const variant = datedVariant.value;
  if (!variant) {
    const home = homeVariant.value;
    if (!home) return {};
    return {
      link: [
        { rel: 'canonical', href: canonicalForHome(home) },
        // The home page's Markdown is the dated Markdown of the day it is
        // showing, not a `/index.md` of its own. A Markdown `/` would be a
        // document whose content changed every morning and whose frontmatter
        // `url:` named an address that would be showing something else by the
        // time anyone followed it — worthless to quote. The dated variant is
        // immutable and citable, and it is the same ten publications. This is
        // how `/` already advertises its RSS feeds: a related representation
        // elsewhere, not a second rendering of this address.
        {
          rel: 'alternate',
          type: 'text/markdown',
          href: markdownUrlFor(home),
          title: 'Revue de presse — source Markdown',
        },
      ],
    };
  }
  return {
    link: [
      // Self-referential, with a default-valued ?classement= normalised away,
      // so the bare address and ?classement=fin-de-journee are not two pages.
      { rel: 'canonical', href: canonicalForHtml(variant) },
      // The Markdown variant of this exact reading — same day, same list, same
      // ranking. One alternate, not six: the other five are alternates of
      // other pages, not of this one.
      {
        rel: 'alternate',
        type: 'text/markdown',
        href: markdownUrlFor(variant),
        title: 'Revue de presse — source Markdown',
      },
    ],
  };
});
</script>

<template>
  <AppShell
    :initial-view="view"
    :initial-date="initialDate"
    :empty-message-key="emptyMessageKey"
    :site-today="siteToday"
  />
  <slot />
</template>
