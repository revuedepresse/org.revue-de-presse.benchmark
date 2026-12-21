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
    <path
      v-if="move === 'up' || move === 'new'"
      d="M8 1.8 L13.4 8.4 H10.1 V13.8 H5.9 V8.4 H2.6 Z"
    />
    <path v-else-if="move === 'down'" d="M8 14.2 L2.6 7.6 H5.9 V2.2 H10.1 V7.6 H13.4 Z" />
    <path v-else d="M1 8 L5.5 3.2 V5.9 H10.5 V3.2 L15 8 L10.5 12.8 V10.1 H5.5 V12.8 Z" />
  </svg>
</template>

<script setup lang="ts">
defineProps<{ move: "up" | "down" | "same" | "new" }>();
</script>
