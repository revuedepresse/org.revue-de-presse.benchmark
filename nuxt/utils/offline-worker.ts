/**
 * Everything the app knows about its own service worker, in one place: the
 * names it stores things under, and which stored things are its to remove.
 */

/** Caches the worker fills. Workbox names the precache after the origin. */
const OURS = [/^rdp-/, /^workbox-precache/];

export function cachesToDiscard(names: readonly string[]): string[] {
  return names.filter((name) => OURS.some((ours) => ours.test(name)));
}

export type WorkerHost = {
  getRegistrations(): Promise<readonly { unregister(): Promise<boolean> }[]>;
};

export type CacheHost = {
  keys(): Promise<string[]>;
  delete(name: string): Promise<boolean>;
};

/**
 * Takes back a worker the reader was given. A page already under one stays
 * under it until it is next loaded, so this reports nothing and is safe to
 * call when there is nothing to take back.
 */
export async function retireOfflineWorker(workers: WorkerHost, caches?: CacheHost): Promise<void> {
  const registrations = await workers.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));

  if (caches === undefined) return;

  const discarded = cachesToDiscard(await caches.keys());
  await Promise.all(discarded.map((name) => caches.delete(name)));
}

/**
 * Whether a version that is ready may take the page over now. Only while the
 * reader is not looking: a page that rewrites itself under someone reading it
 * is worse than a page that is a version behind.
 */
export function mayTakeOver(visibility: string, ready: boolean): boolean {
  return ready && visibility === 'hidden';
}

/** Whether to load the page again, having been taken over. Once, and unseen. */
export function mayReload(visibility: string, alreadyReloading: boolean): boolean {
  return !alreadyReloading && visibility === 'hidden';
}
