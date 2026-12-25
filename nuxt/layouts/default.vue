<script setup lang="ts">
import type { ViewKey } from '~/types/page-meta';
import {
  SITE_ORIGIN,
  canonicalForHome,
  canonicalForHtml,
  markdownUrlFor,
  parseDatedPath,
  type DayVariant,
  LIVE_PATH,
  liveUrl,
} from '~/utils/addresses';
import { dateFromYmd, yesterdayYmd } from '~/utils/dates';
import { descriptionFor, staticPageMeta, titleFor } from '~/utils/page-meta-text';
import { PUBLISHER_LISTS, publisherListFromQuery, slugForList } from '~/utils/publisher-lists';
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
  const date = dateFromYmd(homeDay.value);
  if (!date) return undefined;
  date.setDate(date.getDate() + 1);
  return date;
});

// The day in progress, as opposed to the settled day `/` shows.
const isLive = computed(() => route.path === LIVE_PATH);

const liveListLabel = computed(() => {
  const id = publisherListFromQuery(route.query.liste);

  return PUBLISHER_LISTS.find((list) => list.id === id)?.label ?? PUBLISHER_LISTS[0].label;
});

const initialDate = computed(() => {
  // The live view is the day that has not finished yet: the one after the day
  // `/` shows, taken from the same pinned value so the two cannot disagree.
  if (isLive.value) return siteToday.value;
  // `/` always means yesterday's top 10, even when arriving from another day.
  if (route.path === '/') return dateFromYmd(homeDay.value);
  const day = route.params.day;
  if (typeof day !== 'string') return undefined;
  return dateFromYmd(day);
});

// Which of the six readings of a dated page this is, or undefined when the
// route is not a dated page. The address names a dimension only when it is not
// the default, so the variant is read back from the path's own segments. It
// has to come from the path and not the query: with the query retired, every
// reading would otherwise report the default one, and each of the six would
// declare the bare address as its canonical — the exact duplication the move
// to paths exists to remove.
//
// This lives in the layout rather than in the dated page component because
// pages/[day].vue is the parent route and renders no <NuxtPage />: the child
// at pages/[day]/actualites-du-[localizedDate].vue never mounts, so a
// useHead() there would never run. The layout does render, on every route.
const datedVariant = computed<DayVariant | undefined>(() => {
  const parsed = parseDatedPath(route.path);
  if (!parsed || parsed.markdown) return undefined;
  return { day: parsed.day, list: parsed.list, ranking: parsed.ranking };
});

// Offered on every view of a ranking — the home page, a dated day and the
// live day — so a reader is never on a ranking without a way to the one that
// is still moving. Not on the sources or the legal pages, which rank nothing.
const { publishers: livePublishers, ready: liveReady } = useLiveReadiness(siteToday);

const liveNotReadyLabel = computed(
  () =>
    `Le classement du jour n'est pas encore disponible : ${livePublishers.value} média${
      livePublishers.value > 1 ? 's' : ''
    } sur les ${LIVE_MINIMUM_PUBLISHERS} nécessaires ont publié jusqu'ici.`,
);

const showsLiveSwitch = computed(
  () => isLive.value || route.path === '/' || datedVariant.value !== undefined,
);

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

// The sources page is one page per list, addressed by query because there is
// no route beneath /sources. The list is named by slug, as the paths and the
// sitemap name it, so a reading is not advertised under two spellings.
const staticListQuery = computed(() => {
  if (view.value !== 'sources') return '';
  const id = publisherListFromQuery(route.query.liste);
  return id === PUBLISHER_LISTS[0].id ? '' : `?liste=${slugForList(id)}`;
});

// Title, description and the social-card tags that mirror them, for whichever
// of the three kinds of page this is. nuxt.config.ts supplies the same four
// strings as a site-wide default, and Unhead replaces a meta tag of the same
// name or property, so naming them here is what stops every address sharing
// one title and one snippet.
const headTextFor = (title: string, description: string, canonical: string) => ({
  title,
  meta: [
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: canonical },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
  ],
});

useHead(() => {
  if (isLive.value) {
    const canonical = liveUrl();

    return {
      ...headTextFor(
        `Revue de presse en direct — ${liveListLabel.value}, le classement du jour en cours`,
        "Le classement du jour, tel qu'il se présente à cette heure. Il n'est pas définitif : il change à mesure que les publications sont relevées.",
        canonical,
      ),
      link: [{ rel: 'canonical', href: canonical }],
      // A page whose content changes under the reader has nothing stable to
      // offer an index, and would compete with the dated page that settles the
      // same day. It is excluded from the sitemap for the same reason.
      meta: [{ name: 'robots', content: 'noindex, follow' }],
    };
  }

  const variant = datedVariant.value;
  if (!variant) {
    const home = homeVariant.value;
    if (!home) {
      // Neither a day nor the home page: the legal pages, the sources, the
      // newsletter. Fixed text, keyed by the view the page declares.
      const fixed = staticPageMeta(view.value);
      if (!fixed) return {};
      // These answered 200 and named no canonical at all. Three of them —
      // the sources page, once per list — are advertised in the sitemap, so
      // they were asking to be indexed while declining to say which address
      // they are. The sources readings keep their query in the canonical:
      // dropping it would have all three claim to be the same page, which
      // contradicts advertising them separately.
      const staticCanonical = `${SITE_ORIGIN}${route.path}${staticListQuery.value}`;
      return {
        ...headTextFor(fixed.title, fixed.description, staticCanonical),
        link: [{ rel: 'canonical', href: staticCanonical }],
      };
    }
    const canonical = canonicalForHome(home);
    return {
      ...headTextFor(
        titleFor(home, { home: true }),
        descriptionFor(home, { home: true }),
        canonical,
      ),
      link: [
        { rel: 'canonical', href: canonical },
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
  const canonical = canonicalForHtml(variant);
  return {
    ...headTextFor(titleFor(variant), descriptionFor(variant), canonical),
    link: [
      // Self-referential, with a default-valued ?classement= normalised away,
      // so the bare address and ?classement=fin-de-journee are not two pages.
      { rel: 'canonical', href: canonical },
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
    :live="isLive"
  >
    <!-- Handed to the shell's header so it is laid out inside the header
         band, beside the title, rather than floating over the thread. -->
    <template v-if="showsLiveSwitch" #header-action>
      <nav class="live-switch" aria-label="Classement du jour">
        <template v-if="isLive">
          <p class="live-switch__state" role="status">
            <span class="live-switch__dot" aria-hidden="true" />En direct
          </p>
          <NuxtLink to="/" class="live-switch__link">Voir hier</NuxtLink>
        </template>
        <NuxtLink
          v-else-if="liveReady"
          :to="LIVE_PATH"
          class="live-switch__link live-switch__link--cta"
        >
          En direct<span class="live-switch__arrow" aria-hidden="true">→</span>
        </NuxtLink>
        <span
          v-else
          class="live-switch__link live-switch__link--cta live-switch__link--unavailable"
          role="link"
          aria-disabled="true"
          :title="liveNotReadyLabel"
        >
          En direct<span class="live-switch__arrow" aria-hidden="true">→</span>
        </span>
      </nav>
    </template>
  </AppShell>
  <slot />
</template>

<style scoped>
.live-switch {
  display: flex;
  gap: 0.4rem;
  align-items: center;
  justify-content: flex-end;
  min-inline-size: 10.625rem;
}

.live-switch__link {
  display: inline-flex;
  gap: 0.35rem;
  align-items: center;
  padding: 0.4rem 0.7rem;
  border-radius: 999px;
  background: #006663;
  color: #fff;
  font: 600 0.78rem/1 system-ui, sans-serif;
  text-decoration: none;
  white-space: nowrap;
}

.live-switch__link:hover,
.live-switch__link:focus-visible {
  background: #00807c;
}

.live-switch__link--unavailable {
  background: #6b7b79;
  cursor: not-allowed;
}

.live-switch__link--unavailable:hover {
  background: #6b7b79;
}

.live-switch__arrow {
  font-size: 1.05em;
}

/* Shown only on the live view, where it reports a state rather than offering
   one: a green pill with a pulsing dot on the settled day read as a badge
   saying the reader was already watching the day in progress. */
.live-switch__state {
  display: inline-flex;
  gap: 0.35rem;
  align-items: center;
  margin: 0;
  padding: 0.4rem 0.6rem;
  border: 1px solid #d3d7d6;
  border-radius: 999px;
  background: #fff;
  color: #1d2321;
  font: 600 0.78rem/1 system-ui, sans-serif;
  white-space: nowrap;
}

.live-switch__dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  background: #e02424;
}

@media (prefers-reduced-motion: no-preference) {
  .live-switch__dot {
    animation: live-switch-pulse 2s ease-in-out infinite;
  }
}

@keyframes live-switch-pulse {
  50% {
    opacity: 0.3;
  }
}
</style>
