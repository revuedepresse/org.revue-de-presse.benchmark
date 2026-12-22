<script setup lang="ts">
// Drawn by the shared AppShell in layouts/default.vue. The placeholder below
// is this page's whole template: rendering nothing at all leaves the client
// with a node the server never sent.
definePageMeta({
  view: 'legal',
  // The address this document is reached at says "legal notice" while the
  // document is a privacy policy, and the form that asks for a privacy
  // policy URL is answered with a link. Serve it under the name it is asked
  // for too. /mentions-legales stays the canonical address — it is what the
  // sitemap lists, what the footer links to, and what the mobile app's deep
  // links register — so this adds a name without splitting the page in two.
  alias: ['/politique-de-confidentialite'],
});
</script>

<template>
  <span v-if="false" />
</template>
