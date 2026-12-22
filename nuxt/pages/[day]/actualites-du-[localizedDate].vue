<script setup lang="ts">
// Drawn by the shared AppShell in layouts/default.vue. The placeholder below
// is this page's whole template: rendering nothing at all leaves the client
// with a node the server never sent.
definePageMeta({
  view: 'main',
  validate: (r) => /^\d{4}-\d{2}-\d{2}$/.test(String(r.params.day)),
});
</script>

<template>
  <span v-if="false" />
</template>
