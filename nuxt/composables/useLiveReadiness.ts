import { computed, type ComputedRef, type Ref } from 'vue';

import { formatYmd } from '~/utils/dates';

// The day in progress is worth ranking once three different publishers are in
// it. Three is what it takes for an order to mean anything — first, second,
// third — and below that the page would be showing a list with nothing to
// compare. Requiring a full ten instead would keep the view shut for most of
// the day to spare a reader a list that is merely short, which is a poor
// trade: a day in progress is expected to be partial, and the page says so.
export const LIVE_MINIMUM_PUBLISHERS = 3;

type RawStatus = { screen_name?: string };

export type LiveReadiness = {
  publishers: ComputedRef<number>;
  ready: ComputedRef<boolean>;
};

/**
 * Whether the day in progress has gathered enough to be ranked. Read by the
 * control that offers the live view and by the calendar cell for that day, so
 * the two cannot disagree; one shared key, so they cost one request between
 * them rather than one each.
 */
export function useLiveReadiness(liveDay: Readonly<Ref<Date | undefined>>): LiveReadiness {
  const { data } = useFetch<unknown>('/api/highlights', {
    key: 'live-readiness',
    query: computed(() => {
      const day = formatYmd(liveDay.value ?? new Date());

      return { startDate: day, endDate: day };
    }),
    default: () => null,
    watch: [liveDay],
  });

  const publishers = computed<number>(() => {
    const raw = data.value as { statuses?: RawStatus[] } | RawStatus[] | null;
    if (!raw) return 0;

    const items: RawStatus[] = Array.isArray(raw) ? raw : (raw.statuses ?? []);
    // Counted by publisher rather than by post: the ranking gives a publisher
    // one place however much it posts, so ten posts from three publishers is
    // not a ranking of ten.
    return new Set(items.map((s) => s.screen_name).filter(Boolean)).size;
  });

  return {
    publishers,
    ready: computed(() => publishers.value >= LIVE_MINIMUM_PUBLISHERS),
  };
}
