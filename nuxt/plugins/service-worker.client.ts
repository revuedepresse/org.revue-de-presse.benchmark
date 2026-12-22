export default defineNuxtPlugin(() => {
  const { offlineMode } = useRuntimeConfig().public;

  if (offlineMode !== true) return;
  if (!('serviceWorker' in navigator)) return;

  const register = (): void => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // An unregistrable worker costs the reader nothing: the site is
      // served from the network exactly as it was before.
    });
  };

  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
});
