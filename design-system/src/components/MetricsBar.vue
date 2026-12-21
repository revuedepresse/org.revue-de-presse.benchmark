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
      ><span class="rdp-metrics-bar__count rdp-metrics-bar__count--repost" :style="countStyle('repost')">{{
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
      ><span class="rdp-metrics-bar__count rdp-metrics-bar__count--like" :style="countStyle('like')">{{
        formatCount(likes, locale ?? "fr-FR")
      }}</span></span
    >
  </div>
</template>

<script setup lang="ts">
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

const countStyle = (metric: "repost" | "like") =>
  props.transitionKey === undefined
    ? undefined
    : { viewTransitionName: `rdp-count-${metric}-${props.transitionKey}` };
</script>