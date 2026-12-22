import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

import { cachesToDiscard, retireOfflineWorker } from './offline-worker';

const here = dirname(fileURLToPath(import.meta.url));
const config = readFileSync(join(here, '..', 'nuxt.config.ts'), 'utf8');

describe('knowing which stored things are ours', () => {
  it('claims every cache the worker is configured to fill', () => {
    const declared = [...config.matchAll(/cacheName:\s*'([^']+)'/g)].map((match) => match[1]!);

    expect(declared.length).toBeGreaterThan(0);
    expect(cachesToDiscard(declared).sort()).toEqual([...declared].sort());
  });

  it('claims the precache, which workbox names after the origin', () => {
    expect(cachesToDiscard(['workbox-precache-v2-https://example.org/'])).toHaveLength(1);
  });

  it('leaves alone what it did not put there', () => {
    expect(cachesToDiscard(['some-other-app', 'images', 'rdp'])).toEqual([]);
  });
});

describe('taking back a worker the reader was given', () => {
  const hosts = (names: string[]) => {
    const unregistered: number[] = [];
    const deleted: string[] = [];

    return {
      unregistered,
      deleted,
      workers: {
        getRegistrations: async () => [0, 1].map((n) => ({
          unregister: async () => {
            unregistered.push(n);

            return true;
          },
        })),
      },
      caches: {
        keys: async () => names,
        delete: async (name: string) => {
          deleted.push(name);

          return true;
        },
      },
    };
  };

  it('unregisters every worker and removes only its own caches', async () => {
    const h = hosts(['rdp-pages', 'rdp-avatars', 'workbox-precache-v2-https://x/', 'someone-else']);
    await retireOfflineWorker(h.workers, h.caches);

    expect(h.unregistered).toEqual([0, 1]);
    expect(h.deleted.sort()).toEqual(['rdp-avatars', 'rdp-pages', 'workbox-precache-v2-https://x/']);
  });

  it('still unregisters where the browser offers no cache storage', async () => {
    const h = hosts([]);
    await retireOfflineWorker(h.workers, undefined);

    expect(h.unregistered).toEqual([0, 1]);
    expect(h.deleted).toEqual([]);
  });
});
