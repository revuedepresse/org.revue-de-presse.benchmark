<script setup lang="ts">
import type { NuxtError } from '#app';

// Errors render inside the site's own shell (header, calendar, sidebar),
// never Nuxt's default error screen. An unknown address keeps its 404
// status; the panel says there is nothing at that address.
const props = defineProps<{ error: NuxtError }>();

const notFound = computed(() => props.error.statusCode === 404);

// `noindex`, whatever went wrong. A crawler that catches a passing failure
// would otherwise index this page under the address it asked for: Googlebot
// did exactly that on `/`, and « Page indisponible — Revue de presse » stayed
// the home page's title in the results long after the site was serving again.
// The page stays crawlable — only its indexing is refused — so the next crawl
// of a recovered address replaces it.
useHead({
  title: notFound.value ? 'Contenu introuvable — Revue de presse' : 'Page indisponible — Revue de presse',
  meta: [{ name: 'robots', content: 'noindex' }],
});
</script>

<template>
  <AppShell initial-view="main" :notice-message-key="notFound ? 'errors.no-content' : 'errors.upstream'" />
</template>
