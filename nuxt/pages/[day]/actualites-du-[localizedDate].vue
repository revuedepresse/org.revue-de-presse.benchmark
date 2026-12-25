<script setup lang="ts">
import { dayIsReal } from '~/utils/addresses';

definePageMeta({
  view: 'main',
  // The shape is not enough: "2026-02-31" matches it, rolls forward to 3
  // March, and would serve that day's content under a date the calendar does
  // not have — a self-canonicalising duplicate of the real page.
  validate: (r) => dayIsReal(String(r.params.day)),
});
</script>

<template>
  <span v-if="false" />
</template>
