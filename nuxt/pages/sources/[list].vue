<script setup lang="ts">
import { parseSourcesPath } from '~/utils/addresses';

definePageMeta({
  view: 'sources',
  // The segment names a publisher list. parseSourcesPath returns undefined
  // for anything the sitemap would not advertise — an unknown slug, a list
  // named by its id rather than its slug, the default spelled out — and that
  // is a 404, not a fallback to the French media. Falling back is what gave
  // one roster an unbounded set of live addresses.
  validate: (route) => parseSourcesPath(route.path) !== undefined,
});
</script>

<template>
  <span v-if="false" />
</template>
