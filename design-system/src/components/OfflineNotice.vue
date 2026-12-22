<template>
  <p class="rdp-offline-notice" role="status">
    <OfflineIcon class="rdp-offline-notice__icon" />
    <span class="rdp-offline-notice__text">
      <span class="rdp-offline-notice__title">{{ t("offline.notice.title") }}</span>
      <span class="rdp-offline-notice__detail">{{ detail }}</span>
    </span>
  </p>
</template>

<script setup lang="ts">
import { computed } from "vue";
import OfflineIcon from "./OfflineIcon.vue";
import { t } from "../utils/i18n";
import type { Locale } from "../utils/i18n";

const props = defineProps<{
  /** When the ranking on screen was last fetched, if it is known. */
  at?: Date | null;
  locale?: Locale;
}>();

const detail = computed(() => {
  if (!props.at) return t("offline.notice.detail");

  const time = new Intl.DateTimeFormat(props.locale ?? "fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(props.at);

  return t("offline.notice.detail-at", { time });
});
</script>
