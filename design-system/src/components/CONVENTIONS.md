# Component conventions

Rules for the single-file components in this directory. They are plain Vue
SFCs: `<template>` plus `<script setup lang="ts">`, consumed by the Nuxt app
through the `@design-system` alias and by `apps/demo` through its own.

## Required

- Strings come from `t(key)` (default impl in `src/utils/i18n.ts`). Atoms accept
  `labelKey` (preferred) or `label` (literal fallback). When both are supplied,
  `labelKey` wins.
- Numbers and dates go through `formatCount` / `formatDate` from
  `src/utils/intl.ts`.
- Colours and spacing come from the component-layer CSS variables —
  `var(--button-bg-primary)`, never a raw colour.
- Props are declared with `defineProps` in the component's own `<script setup>`,
  not in a separate file.

## Text and spacing

Write real spaces between a run of text and whatever follows it, and keep the
space on the same line as the text. A template that wraps between a word and an
inline element renders them glued together: the page has shipped
`assurées parThierry Marianne` and `au<a>projet</a>` this way.
`tests/unit/emitted-text-spacing.test.ts` guards the cases already found.

## Styling

Component CSS lives in `src/styles/components.css`, one shared sheet for the
whole set, loaded by the app via the `@design-system-css` alias. Components
carry no `<style>` block: a scoped block would ship a second stylesheet and
scoping attributes the app does not expect. Add a component's rules to the
shared sheet under its own `rdp-<component>` prefix.

## Testing

Tests live in `tests/unit/<ComponentName>.test.ts` and assert against
`src/components/<Component>.vue`. `vitest.config.mjs` loads
`@vitejs/plugin-vue`, so a test may either match the component's source text or
server-render it.
