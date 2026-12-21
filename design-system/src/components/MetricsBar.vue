<template>
  <div class="rdp-metrics-bar">
    <span
      class="rdp-metrics-bar__pill rdp-metrics-bar__pill--repost"
      role="img"
      :aria-label="
        t(
          'metrics.reposts.aria-label',
          {
            count: reposts,
          },
          locale ?? 'fr-FR'
        )
      "
      ><span class="rdp-metrics-bar__icon rdp-metrics-bar__icon--repost"
        ><Icon name="retweet" :size="16" :decorative="true"></Icon></span
      ><span :class="countClass('repost')" :style="countStyle('repost')">{{
        formatCount(reposts, locale ?? "fr-FR")
      }}</span></span
    ><span
      class="rdp-metrics-bar__pill rdp-metrics-bar__pill--like"
      role="img"
      :aria-label="
        t(
          'metrics.likes.aria-label',
          {
            count: likes,
          },
          locale ?? 'fr-FR'
        )
      "
      ><span class="rdp-metrics-bar__icon rdp-metrics-bar__icon--like"
        ><Icon name="like-metric" :size="16" :decorative="true"></Icon></span
      ><span :class="countClass('like')" :style="countStyle('like')">{{
        formatCount(likes, locale ?? "fr-FR")
      }}</span></span
    >
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

import { t } from "../utils/i18n";
import { formatCount } from "../utils/intl";
import type { Locale } from "../utils/i18n";
import Icon from "./Icon.vue";

type MetricsBarProps = {
  replies: number;
  reposts: number;
  likes: number;
  locale?: Locale;
  /** Identifier of the post these counts belong to. Given one, each count
   *  takes a view-transition name, so a count that changes while the post
   *  keeps its rank is animated rather than swapped silently. */
  transitionKey?: string;
};

const props = defineProps<MetricsBarProps>();

// Whether each count has just risen. Compared before the render that shows
// the new value, so the markup that the view transition captures already says
// which way the number went. A count that fell or held still keeps its name —
// it must, or there would be no pair to animate between — but carries a class
// that animates it not at all.
const rose = ref({ repost: false, like: false });
let previous: { reposts: number; likes: number } | null = null;

watch(
  () => [props.reposts, props.likes] as const,
  ([reposts, likes]) => {
    rose.value = {
      repost: previous !== null && reposts > previous.reposts,
      like: previous !== null && likes > previous.likes,
    };
    previous = { reposts, likes };
  },
  { immediate: true, flush: "sync" },
);

const countClass = (metric: "repost" | "like") => [
  "rdp-metrics-bar__count",
  `rdp-metrics-bar__count--${metric}`,
  rose.value[metric] ? "" : "rdp-metrics-bar__count--steady",
];

const countStyle = (metric: "repost" | "like") =>
  props.transitionKey === undefined
    ? undefined
    : { viewTransitionName: `rdp-count-${metric}-${props.transitionKey}` };
</script>