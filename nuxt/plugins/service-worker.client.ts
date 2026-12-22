import { cachesToDiscard, retireOfflineWorker } from '~/utils/offline-worker';

export default defineNuxtPlugin(() => {
  if (!('serviceWorker' in navigator)) return;

  const { offlineMode } = useRuntimeConfig().public;
  const caches = 'caches' in window ? window.caches : undefined;

  if (offlineMode !== true) {
    void retireOfflineWorker(navigator.serviceWorker, caches).catch(() => {
      // Nothing to take back, or the browser will not say: either way the
      // reader keeps the site they already had.
    });

    return;
  }

  const register = (): void => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // An unregistrable worker costs the reader nothing: the site is
      // served from the network exactly as it was before.
    });
  };

  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
});

export { cachesToDiscard };
