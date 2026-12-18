<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<style>
@import '@tokens/tokens.css';
@import '@design-system-css';

@font-face {
  font-family: 'Signika';
  src: url('/fonts/signika-regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Roboto';
  src: url('/fonts/roboto-regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
html,
body,
#__nuxt {
  margin: 0;
  padding: 0;
  background: var(--color-taupe-grey);
  font-family: 'Roboto', sans-serif;
}
</style>
