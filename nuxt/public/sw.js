// The offline worker. Everything it decides is decided by the pure functions
// at the top, which read nothing and perform nothing; everything below them
// is effect. Version the stores when their shape changes, not per deploy:
// build assets already carry a hash in their address.
const BUILD = 'v1';

const PAGES = `rdp-pages-${BUILD}`;
const ASSETS = `rdp-assets-${BUILD}`;
const AVATARS = `rdp-avatars-${BUILD}`;
const SHELL = `rdp-shell-${BUILD}`;

const FALLBACK = '/offline';
const KEPT = [FALLBACK, '/manifest.webmanifest'];
const TIMEOUT = 5000;
const AVATAR_PREFIX = 'https://cdn.bsky.app/img/';

function planFor(url, origin, navigating) {
  if (url.startsWith(AVATAR_PREFIX)) return { strategy: 'cache-first', store: AVATARS };
  if (!url.startsWith(origin + '/')) return { strategy: 'pass', store: '' };

  const path = pathOf(url, origin);

  if (KEPT.includes(path)) return { strategy: 'cache-first', store: SHELL };
  if (path.startsWith('/_nuxt/')) return { strategy: 'cache-first', store: ASSETS };
  if (path.startsWith('/api/')) return { strategy: 'network-first', store: PAGES };
  if (navigating) return { strategy: 'network-first', store: PAGES };

  return { strategy: 'pass', store: '' };
}

function staleStores(names) {
  const current = [PAGES, ASSETS, AVATARS, SHELL];

  return names.filter((name) => name.startsWith('rdp-') && !current.includes(name));
}

function pathOf(url, origin) {
  const after = url.slice(origin.length);
  const cut = after.indexOf('?');

  return cut === -1 ? after : after.slice(0, cut);
}

self.addEventListener('install', (event) => {
  // No skipWaiting here: a new worker waits until the page says the reader
  // is not looking. Where there is no worker yet there is nothing to wait
  // for, and the browser activates it at once.
  event.waitUntil(caches.open(SHELL).then((store) => store.addAll(KEPT)));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'take-over') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(staleStores(names).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const navigating = request.mode === 'navigate';
  const plan = planFor(request.url, self.location.origin, navigating);
  if (plan.strategy === 'pass') return;

  event.respondWith(
    plan.strategy === 'cache-first'
      ? fromStore(request, plan.store)
      : fromNetwork(request, plan.store, navigating),
  );
});

async function fromStore(request, store) {
  const kept = await caches.match(request);
  if (kept !== undefined) return kept;

  const answer = await fetch(request);
  // That content network sends no access-control header, so its answers are
  // opaque: status 0, a body no script reads, which an image draws anyway.
  if (answer.ok || answer.type === 'opaque') {
    const open = await caches.open(store);
    await open.put(request, answer.clone());
  }

  return answer;
}

async function fromNetwork(request, store, navigating) {
  try {
    const answer = await withTimeout(fetch(request), TIMEOUT);
    if (answer.ok) {
      const open = await caches.open(store);
      await open.put(request, answer.clone());
    }

    return answer;
  } catch (failure) {
    const kept = await caches.match(request);
    if (kept !== undefined) return kept;

    if (navigating) {
      const page = await caches.match(FALLBACK);
      if (page !== undefined) return page;
    }

    return Response.error();
  }
}

function withTimeout(answer, ms) {
  return Promise.race([
    answer,
    new Promise((resolve, reject) => setTimeout(() => reject(new Error('slow')), ms)),
  ]);
}
