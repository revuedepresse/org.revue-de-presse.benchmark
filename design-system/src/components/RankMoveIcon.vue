<template>
  <svg
    class="rdp-rank-move-icon"
    viewBox="0 0 16 16"
    width="11"
    height="11"
    fill="currentColor"
    focusable="false"
    aria-hidden="true"
  >
    <path v-if="move === 'up'" d="M8 1.8 L13.4 8.4 H10.1 V13.8 H5.9 V8.4 H2.6 Z" />
    <path v-else-if="move === 'down'" d="M8 14.2 L2.6 7.6 H5.9 V2.2 H10.1 V7.6 H13.4 Z" />
    <path
      v-else-if="move === 'same'"
      d="M1 8 L5.5 3.2 V5.9 H10.5 V3.2 L15 8 L10.5 12.8 V10.1 H5.5 V12.8 Z"
    />
    <path v-else d="M8 1.6 L9.7 6.3 L14.4 8 L9.7 9.7 L8 14.4 L6.3 9.7 L1.6 8 L6.3 6.3 Z" />
  </svg>
</template>

<script setup lang="ts">
// One family, all arrows. A shaft with a head going up, the same going down,
// and a shaft with a head at each end for a place held: it points both ways
// and therefore nowhere, which is what staying put looks like. A bare
// triangle, or a sign such as + or -, says less — an arrow is read as motion
// before it is read at all.
//
// A star rather than an arrow for a post entering the ranking: it has no
// earlier place to have travelled from, so there is no direction to draw.
//
// Drawn rather than typed, so the shapes keep one weight and one baseline
// wherever the page is read, and cannot be swapped for an emoji by a font.
defineProps<{ move: "up" | "down" | "same" | "new" }>();
</script>
