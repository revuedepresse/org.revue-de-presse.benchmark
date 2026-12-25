<script setup lang="ts">
definePageMeta({
  view: 'main',
  // Anything the sitemap would not advertise is a 404, not a fallback.
  validate: (route) => parseLivePath(route.path) !== undefined,
});
</script>

<template>
  <span v-if="false" />
</template>
