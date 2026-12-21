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
    <path v-if="move === 'up'" d="M8 3.2 L14 11.6 Q14.4 12.4 13.5 12.4 H2.5 Q1.6 12.4 2 11.6 Z" />
    <path
      v-else-if="move === 'down'"
      d="M8 12.8 L2 4.4 Q1.6 3.6 2.5 3.6 H13.5 Q14.4 3.6 14 4.4 Z"
    />
    <rect v-else-if="move === 'same'" x="3" y="6.4" width="10" height="3.2" rx="1.6" />
    <path
      v-else
      d="M8 1.6 L9.7 6.3 L14.4 8 L9.7 9.7 L8 14.4 L6.3 9.7 L1.6 8 L6.3 6.3 Z"
    />
  </svg>
</template>

<script setup lang="ts">
// Drawn rather than typed. A triangle and a bar written as text are whatever
// the resolved font makes of them: different weights, different baselines,
// and on some platforms an emoji substituted for the shape. These three sit on
// one 16-square grid with matched optical weight, so the three states of a
// rank read as one family and the flat bar sits exactly between the triangles.
defineProps<{ move: "up" | "down" | "same" | "new" }>();
</script>
