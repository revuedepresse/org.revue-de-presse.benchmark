<script setup lang="ts">
import { parseDatedPath } from '~/utils/addresses';

definePageMeta({
  view: 'main',
  // The segments after the date name a list and a ranking. parseDatedPath
  // returns undefined for anything the sitemap would not advertise — an
  // unknown slug, the two in the wrong order, a repeated dimension, a default
  // spelled out — and that is a 404, not a fallback to the default reading.
  // Falling back is how the date suffix became an unbounded set of live
  // addresses, each resting on a canonical a crawler may override.
  validate: (route) => parseDatedPath(route.path) !== undefined,
});
</script>

<template>
  <span v-if="false" />
</template>
