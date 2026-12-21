import { computed, type ComputedRef, type Ref } from 'vue';

import { formatYmd } from '~/utils/dates';

// Distinct publishers, not posts.
export const LIVE_MINIMUM_PUBLISHERS = 3;

type RawStatus = { screen_name?: string };

export type LiveReadiness = {
  publishers: ComputedRef<number>;
  ready: ComputedRef<boolean>;
};

/**
 * Whether the day in progress has gathered enough to be ranked. Callers share
 * one request and one answer through the fixed key below.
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
    return new Set(items.map((s) => s.screen_name).filter(Boolean)).size;
  });

  return {
    publishers,
    ready: computed(() => publishers.value >= LIVE_MINIMUM_PUBLISHERS),
  };
}
