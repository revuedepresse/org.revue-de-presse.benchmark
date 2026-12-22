import { cachesToDiscard, mayReload, mayTakeOver, retireOfflineWorker } from '~/utils/offline-worker';

/** How often an open page asks whether a newer version has been published. */
const ASK_EVERY = 30 * 60 * 1000;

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
    void navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        watch(registration);
      })
      .catch(() => {
        // An unregistrable worker costs the reader nothing: the site is
        // served from the network exactly as it was before.
      });
  };

  const watch = (registration: ServiceWorkerRegistration): void => {
    let reloading = false;

    const handOver = (): void => {
      const ready = registration.waiting;

      if (ready !== null && mayTakeOver(document.visibilityState, true)) {
        ready.postMessage({ type: 'take-over' });
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!mayReload(document.visibilityState, reloading)) return;

      reloading = true;
      window.location.reload();
    });

    registration.addEventListener('updatefound', () => {
      const arriving = registration.installing;

      arriving?.addEventListener('statechange', () => {
        if (arriving.state === 'installed') handOver();
      });
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') handOver();
      else void registration.update();
    });

    window.setInterval(() => {
      void registration.update();
    }, ASK_EVERY);

    handOver();
  };

  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
});

export { cachesToDiscard };
